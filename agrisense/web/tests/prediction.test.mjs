import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInstance } from 'i18next';
import ts from 'typescript';
import { getDemoPrediction } from '../src/api/demoPrediction.ts';
import { getPredictionTreatment, requestLeafPrediction } from '../src/api/prediction.ts';

const endpoint = 'https://api.example.test/api/v1/predict';
const photo = new File(['photo bytes'], 'leaf.webp', { type: 'image/webp' });
const classResult = { class_id: 'Apple___Black_rot', crop: 'Apple', disease: 'Black rot', confidence: 0.9321 };
const treatmentOption = { name: 'Treatment from API', dosage: 'Dosage from API', timing: 'Timing from API', precautions: 'Precautions from API' };
const chemical = { ...treatmentOption, name: 'Chemical from API' };
const success = {
  prediction_id: 'pred-backend',
  status: 'success',
  top_prediction: classResult,
  top_3: [
    classResult,
    { class_id: 'Apple___Apple_scab', crop: 'Apple', disease: 'Apple scab', confidence: 0.0412 },
    { class_id: 'Apple___healthy', crop: 'Apple', disease: 'Healthy', confidence: 0.0131 },
  ],
  is_confident: true,
  confidence_threshold_applied: 0.65,
  guidance_message: 'Guidance from API',
  treatment: { organic: treatmentOption, chemical },
  latency_ms: 0,
  timestamp: '2026-12-14T09:00:00',
  location: null,
};

const responseFor = (value) => async () => Response.json(value);
const hasCode = (code) => (error) => error.code === code;

test('uploads multipart with the requested locale and preserves the exact response, including zero milliseconds', async () => {
  const actual = await requestLeafPrediction(endpoint, photo, ' potato ', 'hi', async (url, options) => {
    assert.equal(url, endpoint);
    assert.equal(options.method, 'POST');
    assert.equal(options.body.get('image').name, 'leaf.webp');
    assert.equal(options.body.get('image').type, 'image/webp');
    assert.equal(await options.body.get('image').text(), 'photo bytes');
    assert.equal(options.body.get('lang'), 'hi');
    assert.equal(options.body.get('crop'), 'potato');
    return Response.json(success);
  });
  assert.deepEqual(actual, success);
  assert.deepEqual(getPredictionTreatment(actual), success.treatment);
});

test('locally reads a camera data URL and omits the automatic crop hint', async () => {
  const dataUrl = 'data:image/jpeg;base64,YWJj';
  await requestLeafPrediction(endpoint, dataUrl, 'all', 'en', async (url, options) => {
    if (url === dataUrl) return fetch(url, options);
    assert.equal(url, endpoint);
    assert.equal(options.body.has('crop'), false);
    assert.equal(options.body.get('image').type, 'image/jpeg');
    assert.equal(await options.body.get('image').text(), 'abc');
    return Response.json(success);
  });
});

for (const status of ['invalid_image', 'unsupported_crop', 'model_unavailable', 'uncertain_retake',
  'insufficient_validation_support', 'crop_mismatch']) {
  test(`${status} remains distinct and cannot provide treatment`, async () => {
    const payload = { ...success, status, is_confident: false };
    const prediction = await requestLeafPrediction(endpoint, photo, undefined, 'en', responseFor(payload));
    assert.equal(prediction.status, status);
    assert.equal(getPredictionTreatment(prediction), null);
  });
}

test('localized healthy class and missing treatment never generate a recommendation', () => {
  assert.equal(getPredictionTreatment({
    ...success,
    top_prediction: { ...classResult, class_id: 'Tomato___healthy', disease: 'स्वस्थ' },
  }), null);
  assert.equal(getPredictionTreatment({ ...success, treatment: null }), null);
});

test('invalid uploads and remote image URLs never make a prediction request', async () => {
  const forbiddenFetch = async () => assert.fail('No network request should be made');
  await assert.rejects(requestLeafPrediction(endpoint, new Blob(), undefined, 'en', forbiddenFetch), hasCode('invalid_image'));
  await assert.rejects(requestLeafPrediction(endpoint, 'https://farm.example.test/leaf.png', undefined, 'en', forbiddenFetch), hasCode('invalid_image'));
});

test('network and HTTP failures are errors, with no second request or demo fallback', async () => {
  let calls = 0;
  const networkFailure = async () => { calls++; throw new TypeError('Failed to fetch'); };
  await assert.rejects(requestLeafPrediction(endpoint, photo, undefined, 'en', networkFailure), hasCode('network'));
  assert.equal(calls, 1);

  for (const [httpStatus, code] of [[400, 'invalid_image'], [413, 'invalid_image'], [503, 'unavailable']]) {
    const fetcher = async () => new Response(null, { status: httpStatus });
    await assert.rejects(requestLeafPrediction(endpoint, photo, undefined, 'en', fetcher), hasCode(code));
  }
});

test('timeout aborts the request', async () => {
  const waitForAbort = (_url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
  await assert.rejects(requestLeafPrediction(endpoint, photo, undefined, 'en', waitForAbort, 5), hasCode('timeout'));
});

test('malformed or inconsistent server responses fail closed', async () => {
  for (const payload of [
    {},
    { ...success, status: 'new_status' },
    { ...success, top_prediction: null },
    { ...success, is_confident: false },
    { ...success, latency_ms: '0' },
    { ...success, top_3: [{ ...classResult, confidence: 1.1 }] },
    { ...success, treatment: { organic: { name: 'Incomplete' }, chemical } },
  ]) {
    await assert.rejects(requestLeafPrediction(endpoint, photo, undefined, 'en', responseFor(payload)), hasCode('invalid_response'));
  }
  await assert.rejects(requestLeafPrediction(endpoint, photo, undefined, 'en', async () => new Response('<html>')), hasCode('invalid_response'));
});

test('demo samples work independently without fetch and remain identifiable', async (context) => {
  const network = context.mock.method(globalThis, 'fetch', async () => assert.fail('Demo must not use fetch'));
  const example = await getDemoPrediction(photo, 'potato', 'hi', 'specimen-apple-scab');
  assert.match(example.prediction_id, /^pred-demo-/);
  assert.equal(example.top_prediction.crop, 'सेब');
  const uncertain = await getDemoPrediction(photo, 'potato', 'en', 'specimen-blurry-uncertain');
  assert.equal(uncertain.status, 'uncertain_retake');
  assert.equal(getPredictionTreatment(uncertain), null);
  assert.equal(network.mock.callCount(), 0);
});

// Compile the real TSX result component in memory to check its rendered output.
const resultUrl = new URL('../src/components/scan/DiagnosisResult.tsx', import.meta.url);
const resultSource = ts.transpileModule(readFileSync(resultUrl, 'utf8'), {
  fileName: resultUrl.pathname,
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const requireForResult = createRequire(resultUrl);
const { I18nextProvider } = requireForResult('react-i18next');
const resultModule = { exports: {} };
new Function('require', 'exports', resultSource)(requireForResult, resultModule.exports);
const { DiagnosisResult } = resultModule.exports;

async function renderResult(prediction, demo = false, lng = 'en') {
  const translator = createInstance();
  const translation = JSON.parse(readFileSync(new URL(`../src/i18n/${lng}.json`, import.meta.url), 'utf8'));
  await translator.init({ lng, fallbackLng: false, resources: { [lng]: { translation } } });
  return renderToStaticMarkup(createElement(I18nextProvider, { i18n: translator },
    createElement(DiagnosisResult, { prediction, demo, imageSrc: 'leaf.webp', onReset() {} })));
}

test('result screen renders actual disease, full confidence precision, ranked classes, guidance and latency', async () => {
  const html = await renderResult(success);
  for (const text of ['Black rot', '93.21%', 'Apple scab', '4.12%', 'Healthy', '1.31%',
    'Guidance from API', 'Server processing time', '0 ms', 'Treatment from API',
    'Dosage from API', 'Timing from API', 'Precautions from API', 'Targeted Chemical Spray']) {
    assert.ok(html.includes(text), text);
  }
});

test('uncertain candidates are labeled and failure results omit all scores and treatments', async () => {
  const uncertain = await renderResult({ ...success, status: 'uncertain_retake', is_confident: false });
  assert.ok(uncertain.includes('Uncertain result'));
  assert.ok(uncertain.includes('Possible classes'));
  assert.ok(uncertain.includes('93.21%'));
  assert.ok(!uncertain.includes(treatmentOption.name));

  for (const status of ['invalid_image', 'unsupported_crop', 'model_unavailable']) {
    const html = await renderResult({ ...success, status, is_confident: false });
    for (const text of ['Black rot', '93.21%', 'Apple scab', treatmentOption.name, chemical.name]) {
      assert.ok(!html.includes(text), `${status} rendered ${text}`);
    }
  }
});

test('Hindi model output is retained, and demo results have no measured latency label', async () => {
  const example = await getDemoPrediction(photo, 'apple', 'hi');
  const html = await renderResult(example, true, 'hi');
  assert.ok(html.includes(example.top_prediction.disease));
  assert.ok(html.includes('डेमो उदाहरण'));
  assert.ok(!html.includes('सर्वर पर जाँच का समय'));
});

for (const [lang, title] of [['en', 'Choose another photo'], ['hi', 'दूसरी फ़ोटो चुनें']]) {
  test(`Real image quality retake in ${lang} renders guidance without candidates or treatment`, async () => {
    const payload = { ...success, status: 'image_quality_retake', is_confident: false,
      top_prediction: null, top_3: [], treatment: null, guidance_message: 'Retake fixture guidance' };
    const result = await requestLeafPrediction(endpoint, photo, undefined, lang, responseFor(payload));
    const html = await renderResult(result, false, lang);
    assert.ok(html.includes(title));
    assert.ok(html.includes(payload.guidance_message));
    assert.ok(!html.includes('93.21%'));
    assert.ok(!html.includes(treatmentOption.name));
    assert.equal(getPredictionTreatment(result), null);
  });
}

for (const [status, title] of [
  ['crop_mismatch', 'Selected crop and predicted crop differ'],
  ['insufficient_validation_support', 'No verified validation support'],
]) {
  test(`Real result renders ${status} with candidates and no treatment`, async () => {
    const html = await renderResult({ ...success, status, is_confident: false });
    for (const text of [title, 'Guidance from API', 'Possible classes', 'Black rot', '93.21%']) {
      assert.ok(html.includes(text), text);
    }
    assert.ok(!html.includes(treatmentOption.name));
    assert.ok(!html.includes(chemical.name));
  });
}
