import { useField } from '../components/common/FieldSession';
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
import { API_BASE_URL } from '../api/realApi';
import { requestLeafPrediction } from '../api/prediction';
import { type LeafPrediction, type PredictionErrorCode, PredictionRequestError } from '../api/prediction';

type ScanError = PredictionErrorCode | 'offline';
type ScanState =
  | { stage: 'capture' }
  | { stage: 'analyzing'; image: string }
  | { stage: 'result'; image: string; prediction: LeafPrediction }
  | { stage: 'error'; error: ScanError };

export const ScanPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAccount();
  const {point:location,busy:locating,error:locationError,locate:addLocation,clear:removeLocation} = useField();
  const [selectedCropId, setSelectedCropId] = useState('all');
  const [scan, setScan] = useState<ScanState>({ stage: 'capture' });
  const pending = useRef(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [scan.stage]);

  const handleCaptureImage = async (image: string) => {
    if (pending.current || !user || locating) return;
    if (!navigator.onLine) {
      setScan({ stage: 'error', error: 'offline' });
      return;
    }

    pending.current = true;
    setScan({ stage: 'analyzing', image });
    try {
      const lang = i18n.resolvedLanguage === 'hi' ? 'hi' : 'en';
      const prediction = await requestLeafPrediction(API_BASE_URL + '/api/v1/account/scan', image, selectedCropId, lang, fetch, 30000, {owner:user.id, key:newEntryId(), location});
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

  const reset = () => { setScan({stage:'capture'}); };

  function summary(prediction: LeafPrediction) {
    const top = prediction.top_prediction;
    return prediction.status === 'success' && top
      ? top.crop + ' · ' + top.disease + ' · ' + new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 2 }).format(top.confidence)
      : t('scan.result.' + prediction.status);
  }
  return (
    <main className="min-h-screen bg-paper text-soil pb-20">
      <OfflineQueueBar demo={false} />
      <div className="cd-scan">
        <header className="cd-scan-head">
          <h1 className="cd-page-title">{t(scan.stage === 'result' ? 'scan.resultLabel' : 'scan.title')}</h1>
          <p className="text-sm max-w-xl mx-auto">{t('scan.subtitle')}</p>
        </header>

        {scan.stage === 'capture' && (
          <div>
            <section aria-label={t('scan.selectCrop')}>
              <CropSelector demo={false} selectedCropId={selectedCropId} onSelectCrop={setSelectedCropId} />
            </section>
            <div className="cd-actions my-4"><button type="button" className="cd-button" disabled={locating} onClick={location ? removeLocation : addLocation}>{t(location ? 'records.removeLocation' : locating ? 'records.locating' : 'records.addLocation')}</button>
              {locationError && <span role="status">{t('records.locationError')}</span>}</div>
            <CameraViewfinder onCaptureImage={handleCaptureImage} />
            <p className="cd-scan-tip"><LeafIcon size={20} />{t('scan.tip')}</p>
          </div>
        )}

        {scan.stage === 'analyzing' && <ScanningSweep demo={false} imageSrc={scan.image} />}
        {scan.stage === 'result' && (
          <>
            <DiagnosisResult demo={false} imageSrc={scan.image} prediction={scan.prediction} onReset={reset}
              onSaveCorrection={user ? async note => {
                await saveEntry(user, newEntryId(), 'correction', summary(scan.prediction) + '\n' + note);
              } : undefined} />
            <div className="cd-save-result"><Link to="/history">{t('nav.history')} →</Link></div>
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
