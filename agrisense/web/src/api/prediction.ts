const inferenceStatuses = [
  'success',
  'uncertain_retake',
  'insufficient_validation_support',
  'crop_mismatch',
  'invalid_image',
  'image_quality_retake',
  'model_unavailable',
  'unsupported_crop',
] as const;

export interface PredictionClass {
  class_id: string;
  crop: string;
  disease: string;
  confidence: number;
}

export interface TreatmentOption {
  name: string;
  dosage: string;
  timing: string;
  precautions: string;
}

export interface LeafPrediction {
  typical_symptoms?: string | null;
  prediction_id: string;
  status: typeof inferenceStatuses[number];
  top_prediction: PredictionClass | null;
  top_3: PredictionClass[];
  is_confident: boolean;
  confidence_threshold_applied: number;
  guidance_message: string;
  treatment: { organic: TreatmentOption; chemical: TreatmentOption } | null;
  latency_ms: number;
  timestamp: string;
  location: { lat: number; lon: number } | null;
}

export type PredictionErrorCode = 'network' | 'timeout' | 'invalid_image' | 'unavailable' | 'invalid_response';

export class PredictionRequestError extends Error {
  readonly code: PredictionErrorCode;

  constructor(code: PredictionErrorCode, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'PredictionRequestError';
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProbability(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= 1;
}

function isPredictionClass(value: unknown): value is PredictionClass {
  return isRecord(value)
    && typeof value.class_id === 'string' && value.class_id.length > 0
    && typeof value.crop === 'string' && value.crop.length > 0
    && typeof value.disease === 'string' && value.disease.length > 0
    && isProbability(value.confidence);
}

function isTreatmentOption(value: unknown): value is TreatmentOption {
  return isRecord(value) && ['name', 'dosage', 'timing', 'precautions'].every(
    (field) => typeof value[field] === 'string',
  );
}

function isLeafPrediction(value: unknown): value is LeafPrediction {
  if (!isRecord(value) || !inferenceStatuses.some((status) => status === value.status)) return false;

  const top = value.top_prediction;
  const treatment = value.treatment;
  const location = value.location;
  return typeof value.prediction_id === 'string' && value.prediction_id.length > 0
    && (top === null || isPredictionClass(top))
    && Array.isArray(value.top_3) && value.top_3.length <= 3 && value.top_3.every(isPredictionClass)
    && value.is_confident === (value.status === 'success')
    && (value.status !== 'success' || isPredictionClass(top))
    && isProbability(value.confidence_threshold_applied)
    && typeof value.guidance_message === 'string'
    && (value.typical_symptoms == null || typeof value.typical_symptoms === 'string')
    && (treatment === null || (isRecord(treatment)
      && isTreatmentOption(treatment.organic) && isTreatmentOption(treatment.chemical)))
    && typeof value.latency_ms === 'number' && Number.isFinite(value.latency_ms) && value.latency_ms >= 0
    && typeof value.timestamp === 'string'
    && (location === null || (isRecord(location)
      && Number.isFinite(location.lat) && Number.isFinite(location.lon)));
}

export function getPredictionTreatment(prediction: LeafPrediction): LeafPrediction['treatment'] {
  if (prediction.status !== 'success' || !prediction.is_confident || !prediction.top_prediction) {
    return null;
  }
  return /(?:^|___)healthy$/i.test(prediction.top_prediction.class_id) ? null : prediction.treatment;
}

export async function requestLeafPrediction(
  endpoint: string,
  image: Blob | string,
  crop?: string,
  lang = 'en',
  fetcher: typeof fetch = fetch,
  timeoutMs = 15000,
  record?: { owner: string; key: string; location?: {lat: number; lon: number} },
): Promise<LeafPrediction> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let photo: Blob;
    if (typeof image === 'string') {
      // Capture supplies a data URL. Accept local blob URLs as well, never remote URLs.
      if (!image.startsWith('data:') && !image.startsWith('blob:')) {
        throw new PredictionRequestError('invalid_image', 'Expected a locally selected image.');
      }
      try {
        const source = await fetcher(image, { signal: controller.signal });
        if (!source.ok) throw new Error('The selected photo could not be read.');
        photo = await source.blob();
      } catch (error) {
        if (controller.signal.aborted) throw error;
        throw new PredictionRequestError('invalid_image', 'The selected photo could not be read.', error);
      }
    } else {
      photo = image;
    }

    if (!photo.size) throw new PredictionRequestError('invalid_image', 'The selected photo is empty.');

    const form = new FormData();
    form.append('image', photo, typeof File !== 'undefined' && photo instanceof File ? photo.name : 'leaf');
    const cropHint = crop?.trim();
    if (cropHint && cropHint !== 'all') form.append('crop', cropHint);
    form.append('lang', lang);
    if (record) {
      form.append('key', record.key);
      if (record.location) {
        form.append('lat', String(record.location.lat));
        form.append('lon', String(record.location.lon));
      }
    }

    const response = await fetcher(endpoint, {
      method: 'POST',
      body: form,
      ...(record && {credentials: 'include' as const, headers: {'X-CropDet-Request': '1', 'X-CropDet-Account': record.owner}}),
      signal: controller.signal,
    });

    if (!response.ok) {
      const code = [400, 413, 415, 422].includes(response.status) ? 'invalid_image' : 'unavailable';
      throw new PredictionRequestError(code, `Prediction API returned HTTP ${response.status}.`);
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw new PredictionRequestError('invalid_response', 'The prediction service returned invalid JSON.', error);
    }
    if (!isLeafPrediction(result)) {
      throw new PredictionRequestError('invalid_response', 'The prediction response does not match the API contract.');
    }
    return result;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new PredictionRequestError('timeout', 'The prediction request timed out.', error);
    }
    if (error instanceof PredictionRequestError) throw error;
    throw new PredictionRequestError('network', 'The prediction service could not be reached.', error);
  } finally {
    clearTimeout(timeout);
  }
}
