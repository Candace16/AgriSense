import { DISEASE_DATABASE, type TreatmentDetails } from '../mocks/diseaseKnowledge.ts';
import { SAMPLE_SPECIMENS } from '../mocks/sampleLeaves.ts';
import type { LeafPrediction } from './prediction.ts';

const specimenDiseaseIds: Record<string, string> = {
  'specimen-wheat-rust': 'wheat-rust',
  'specimen-potato-blight': 'potato-late-blight',
  'specimen-apple-scab': 'apple-scab',
  'specimen-tomato-healthy': 'healthy',
  'specimen-blurry-uncertain': 'potato-late-blight',
};

export async function getDemoPrediction(
  _image: Blob | string,
  crop?: string,
  lang?: string,
  specimenId?: string,
): Promise<LeafPrediction> {
  const specimen = SAMPLE_SPECIMENS.find((sample) => sample.id === specimenId)
    ?? SAMPLE_SPECIMENS.find((sample) => sample.cropEn.toLowerCase() === crop?.toLowerCase())
    ?? SAMPLE_SPECIMENS[1];
  const disease = DISEASE_DATABASE[specimenDiseaseIds[specimen.id]];
  const isHindi = lang === 'hi';
  const status = specimen.state === 'uncertain' ? 'uncertain_retake' : 'success';
  const diagnosis = {
    class_id: disease.id,
    crop: isHindi ? specimen.cropHi : specimen.cropEn,
    disease: isHindi ? specimen.diseaseHi : specimen.diseaseEn,
    confidence: specimen.confidence,
  };
  const localizeTreatment = (item: TreatmentDetails) => ({
    name: isHindi ? item.nameHi : item.nameEn,
    dosage: isHindi ? item.dosageHi : item.dosageEn,
    timing: isHindi ? item.timingHi : item.timingEn,
    precautions: isHindi ? item.precautionsHi : item.precautionsEn,
  });

  return {
    prediction_id: `pred-demo-${Date.now()}`,
    status,
    top_prediction: diagnosis,
    top_3: [diagnosis],
    is_confident: status === 'success',
    confidence_threshold_applied: 0.65,
    guidance_message: isHindi ? 'यह परिणाम एक उदाहरण है।' : 'This is an example result.',
    treatment: specimen.state === 'confident'
      ? { organic: localizeTreatment(disease.organic), chemical: localizeTreatment(disease.chemical) }
      : null,
    latency_ms: 0,
    timestamp: new Date().toISOString(),
    location: null,
  };
}
