import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CropSelector } from '../components/scan/CropSelector';
import { CameraViewfinder } from '../components/scan/CameraViewfinder';
import { ScanningSweep } from '../components/scan/ScanningSweep';
import { DiagnosisResult } from '../components/scan/DiagnosisResult';
import { OfflineQueueBar } from '../components/scan/OfflineQueueBar';
import { useApi, useDataMode } from '../api';
import { type LeafPrediction, type PredictionErrorCode, PredictionRequestError } from '../api/prediction';

type ScanError = PredictionErrorCode | 'offline';
type ScanState =
  | { stage: 'capture' }
  | { stage: 'analyzing'; image: string }
  | { stage: 'result'; image: string; prediction: LeafPrediction }
  | { stage: 'error'; error: ScanError };

export const ScanPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useDataMode();
  const demo = mode === 'demo';
  const api = useApi();
  const [selectedCropId, setSelectedCropId] = useState('all');
  const [scan, setScan] = useState<ScanState>({ stage: 'capture' });
  const pending = useRef(false);

  const handleCaptureImage = async (image: string, specimenId?: string) => {
    if (pending.current || (specimenId && !demo)) return;
    if (!demo && !navigator.onLine) {
      setScan({ stage: 'error', error: 'offline' });
      return;
    }

    pending.current = true;
    setScan({ stage: 'analyzing', image });
    try {
      const lang = i18n.resolvedLanguage === 'hi' ? 'hi' : 'en';
      const prediction = await api.predictLeaf(image, selectedCropId, lang, specimenId);
      setScan({ stage: 'result', image, prediction });
    } catch (error) {
      console.warn('Leaf prediction failed.', error);
      setScan({
        stage: 'error',
        error: error instanceof PredictionRequestError ? error.code : 'unavailable',
      });
    } finally {
      pending.current = false;
    }
  };

  const reset = () => setScan({ stage: 'capture' });

  return (
    <main className="min-h-screen bg-paper text-soil pb-20">
      <OfflineQueueBar demo={demo} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <header className="text-center mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold mb-2">{t('scan.title')}</h1>
          <p className="text-sm max-w-xl mx-auto">{t(demo ? 'scan.demoSubtitle' : 'scan.subtitle')}</p>
          <div className="mt-4 inline-flex rounded-lg border border-clay/40 overflow-hidden" role="group" aria-label={t('scan.modeLabel')}>
            {(['real', 'demo'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                disabled={scan.stage === 'analyzing'}
                className={mode === option ? 'px-4 py-2 text-sm bg-forest text-white' : 'px-4 py-2 text-sm'}
                onClick={() => {
                  if (mode === option) return;
                  setSelectedCropId('all');
                  setMode(option);
                  reset();
                }}
              >
                {t(`scan.mode.${option}`)}
              </button>
            ))}
          </div>
        </header>

        {scan.stage === 'capture' && (
          <div className="space-y-8">
            <section className="border border-clay/30 rounded-2xl p-5 sm:p-6">
              <h2 className="font-serif font-bold mb-3">{t('scan.selectCrop')}</h2>
              <CropSelector demo={demo} selectedCropId={selectedCropId} onSelectCrop={setSelectedCropId} />
            </section>
            <section className="border border-clay/30 rounded-2xl p-5 sm:p-6">
              <h2 className="font-serif font-bold mb-4 text-center">{t('scan.captureLeaf')}</h2>
              <CameraViewfinder demo={demo} selectedCropId={selectedCropId} onCaptureImage={handleCaptureImage} />
            </section>
          </div>
        )}

        {scan.stage === 'analyzing' && <ScanningSweep demo={demo} imageSrc={scan.image} />}
        {scan.stage === 'result' && (
          <DiagnosisResult demo={demo} imageSrc={scan.image} prediction={scan.prediction} onReset={reset} />
        )}
        {scan.stage === 'error' && (
          <div className="rounded-xl border border-terracotta/40 p-5">
            <p role="alert" className="mb-4">{t(`scan.error.${scan.error}`)}</p>
            <button type="button" onClick={reset} className="rounded-lg bg-forest text-white px-4 py-2">
              {t('scan.scanAnother')}
            </button>
          </div>
        )}
      </div>
    </main>
  );
};

export default ScanPage;
