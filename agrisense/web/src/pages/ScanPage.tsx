import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LeafIcon } from '../components/common/Icons';
import { useAccount } from '../components/common/AccountSession';
import { newEntryId, saveEntry } from '../api/account';
import { Link } from 'react-router-dom';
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
  const { user } = useAccount();
  const [saveState, setSaveState] = useState<'idle' | 'busy' | 'saved' | 'error'>('idle');
  const scanKey = useRef('');
  const [selectedCropId, setSelectedCropId] = useState('all');
  const [scan, setScan] = useState<ScanState>({ stage: 'capture' });
  const pending = useRef(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [scan.stage]);

  const handleCaptureImage = async (image: string, specimenId?: string) => {
    if (pending.current || (specimenId && !demo)) return;
    if (!demo && !navigator.onLine) {
      setScan({ stage: 'error', error: 'offline' });
      return;
    }

    pending.current = true;
    if (user) scanKey.current = newEntryId();
    setSaveState('idle');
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

  function summary(prediction: LeafPrediction) {
    const top = prediction.top_prediction;
    return prediction.status === 'success' && top
      ? top.crop + ' · ' + top.disease + ' · ' + new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 2 }).format(top.confidence)
      : t('scan.result.' + prediction.status);
  }
  async function storeScan() {
    if (!user || scan.stage !== 'result' || saveState === 'busy') return;
    setSaveState('busy');
    try {
      await saveEntry(user, scanKey.current, demo ? 'demo_scan' : 'real_scan', summary(scan.prediction));
      setSaveState('saved');
    } catch { setSaveState('error'); }
  }

  return (
    <main className="min-h-screen bg-paper text-soil pb-20">
      <OfflineQueueBar demo={demo} />
      <div className="cd-scan">
        <header className="cd-scan-head">
          <h1 className="cd-page-title">{t(scan.stage === 'result' ? 'scan.resultLabel' : 'scan.title')}</h1>
          <p className="text-sm max-w-xl mx-auto">{t(demo ? 'scan.demoSubtitle' : 'scan.subtitle')}</p>
          <div className="cd-mode" role="group" aria-label={t('scan.modeLabel')}>
            {(['real', 'demo'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                disabled={scan.stage === 'analyzing'}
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
          <div>
            <section aria-label={t('scan.selectCrop')}>
              <CropSelector demo={demo} selectedCropId={selectedCropId} onSelectCrop={setSelectedCropId} />
            </section>
            <CameraViewfinder demo={demo} selectedCropId={selectedCropId} onCaptureImage={handleCaptureImage} />
            {!demo && <p className="cd-scan-tip"><LeafIcon size={20} />{t('scan.tip')}</p>}
          </div>
        )}

        {scan.stage === 'analyzing' && <ScanningSweep demo={demo} imageSrc={scan.image} />}
        {scan.stage === 'result' && (
          <>
            <DiagnosisResult demo={demo} imageSrc={scan.image} prediction={scan.prediction} onReset={reset}
              onSaveCorrection={user ? async note => {
                await saveEntry(user, newEntryId(), 'correction', summary(scan.prediction) + '\n' + note);
              } : undefined} />
            {user && <div className="cd-save-result">
              {saveState === 'saved' ? <Link to="/account">{t('account.saved')} →</Link>
                : <button type="button" className="cd-button" disabled={saveState === 'busy'} onClick={storeScan}><LeafIcon size={17}/>{t('account.saveScan')}</button>}
              {saveState === 'error' && <p role="alert">{t('account.errors.offline')}</p>}
            </div>}
          </>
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
