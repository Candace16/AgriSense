import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { getPredictionTreatment, type LeafPrediction } from '../../api/prediction.ts';

interface DiagnosisResultProps {
  demo: boolean;
  imageSrc: string;
  prediction: LeafPrediction;
  onReset: () => void;
}

export function DiagnosisResult({ demo, imageSrc, prediction, onReset }: DiagnosisResultProps) {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<'organic' | 'chemical'>('organic');
  const [speaking, setSpeaking] = useState(false);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [note, setNote] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const top = prediction.top_prediction;
  const successful = prediction.status === 'success' && prediction.is_confident && top !== null;
  const canShowScores = successful || prediction.status === 'uncertain_retake'
    || prediction.status === 'insufficient_validation_support' || prediction.status === 'crop_mismatch';
  const treatment = getPredictionTreatment(prediction);
  const confidenceFormat = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'percent',
    maximumFractionDigits: 8,
  });
  const title = successful ? top.disease : t(`scan.result.${prediction.status}`);
  const guidance = canShowScores || prediction.status === 'image_quality_retake' ? prediction.guidance_message : '';

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function toggleAudio() {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }

    const organic = treatment?.organic;
    const text = organic
      ? [title, guidance, organic.name, organic.dosage, organic.timing, organic.precautions].join('. ')
      : [title, guidance].filter(Boolean).join('. ');
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    speech.onend = speech.onerror = () => setSpeaking(false);
    synth.speak(speech);
    setSpeaking(true);
  }

  function saveCorrection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!top || !note.trim()) return;
    try {
      const existing: unknown = JSON.parse(localStorage.getItem('agrisense_field_feedback') ?? '[]');
      if (!Array.isArray(existing)) throw new Error('Existing feedback is not a list.');
      localStorage.setItem('agrisense_field_feedback', JSON.stringify([...existing, {
        predictionId: prediction.prediction_id,
        diseaseId: top.class_id,
        timestamp: new Date().toISOString(),
        userNote: note.trim(),
        originalConfidence: top.confidence,
      }]));
      setFeedbackStatus('saved');
      setNote('');
    } catch (error) {
      console.warn('Could not store the correction locally.', error);
      setFeedbackStatus('error');
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5" aria-label={t('scan.resultLabel')}>
      <div className="rounded-2xl border-2 border-forest p-5 sm:p-7">
        <div className="flex flex-wrap gap-4 items-start justify-between">
          <div className="flex gap-4 items-start min-w-0">
            <img src={imageSrc} alt={t('scan.leafPreview')} className="w-18 h-18 rounded-xl object-cover shrink-0" />
            <div className="min-w-0">
              {demo && <p className="text-sm font-semibold">{t('scan.demoExample')}</p>}
              {successful && <p className="text-sm">{top.crop}</p>}
              <h2 className="font-serif text-2xl sm:text-3xl font-bold break-words">{title}</h2>
              {successful && (
                <p className="mt-1 text-sm">{t('scan.confidence')} {confidenceFormat.format(top.confidence)}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {typeof window !== 'undefined' && 'speechSynthesis' in window && (
              <button type="button" aria-pressed={speaking} onClick={toggleAudio} className="rounded-lg border border-clay/40 px-3 py-2 text-sm">
                {t(speaking ? 'scan.stopReadAloud' : 'scan.readAloud')}
              </button>
            )}
            <button type="button" onClick={onReset} className="rounded-lg bg-forest text-white px-3 py-2 text-sm">
              {t('scan.scanAnother')}
            </button>
          </div>
        </div>
        {guidance && <p className="mt-4 text-sm">{guidance}</p>}
        {!demo && (
          <p className="mt-3 text-xs">{t('scan.backendLatency', { ms: prediction.latency_ms })}</p>
        )}
      </div>

      {canShowScores && prediction.top_3.length > 0 && (
        <section className="rounded-xl border border-clay/40 p-5">
          <h3 className="font-serif font-bold mb-3">
            {t(successful ? 'scan.rankedPredictions' : 'scan.uncertainCandidates')}
          </h3>
          <ol className="list-decimal pl-5 space-y-3">
            {prediction.top_3.map((candidate) => (
              <li key={candidate.class_id}>
                <div className="flex flex-wrap justify-between gap-x-4 text-sm">
                  <span>{candidate.disease} · {candidate.crop}</span>
                  <span className="font-mono">{confidenceFormat.format(candidate.confidence)}</span>
                </div>
                <progress value={candidate.confidence} max={1} aria-label={candidate.disease} className="h-2 w-full" />
              </li>
            ))}
          </ol>
        </section>
      )}

      {treatment && (
        <section className="rounded-xl border border-clay/40 overflow-hidden" aria-label={t('scan.treatmentLabel')}>
          <div className="grid grid-cols-2 border-b border-clay/40">
            {(['organic', 'chemical'] as const).map((option) => (
              <button key={option} type="button" aria-pressed={activeTab === option}
                onClick={() => setActiveTab(option)}
                className={activeTab === option ? 'p-3 bg-forest text-white' : 'p-3'}>
                {t(option === 'organic' ? 'scan.organicTab' : 'scan.chemicalTab')}
              </button>
            ))}
          </div>
          <div className="p-5">
            <h3 className="font-serif font-bold text-lg">{treatment[activeTab].name}</h3>
            <dl className="mt-3 space-y-3 text-sm">
              <div><dt className="font-bold">{t('scan.dosage')}</dt><dd>{treatment[activeTab].dosage}</dd></div>
              <div><dt className="font-bold">{t('scan.timing')}</dt><dd>{treatment[activeTab].timing}</dd></div>
              <div><dt className="font-bold">{t('scan.precautions')}</dt><dd>{treatment[activeTab].precautions}</dd></div>
            </dl>
          </div>
        </section>
      )}

      {successful && !demo && (
        <div className="border-t border-clay/30 pt-4">
          <button type="button" aria-expanded={correctionOpen} onClick={() => setCorrectionOpen(!correctionOpen)}
            className="text-sm underline">
            {t('scan.flagIncorrect')}
          </button>
          {correctionOpen && (
            <form onSubmit={saveCorrection} className="mt-3 space-y-3">
              <label htmlFor="correction-note" className="block text-sm">{t('scan.correctionTitle')}</label>
              <textarea id="correction-note" value={note} onChange={(event) => setNote(event.target.value)} required
                rows={3} className="w-full rounded border border-clay/40 p-2" />
              <button type="submit" className="rounded-lg bg-forest text-white px-3 py-2 text-sm">
                {t('scan.submitCorrection')}
              </button>
              {feedbackStatus !== 'idle' && (
                <p role="status" className="text-sm">
                  {t(feedbackStatus === 'saved' ? 'scan.correctionThanks' : 'scan.correctionError')}
                </p>
              )}
            </form>
          )}
        </div>
      )}
    </section>
  );
}
