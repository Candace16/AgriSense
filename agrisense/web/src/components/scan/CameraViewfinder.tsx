import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { CameraShutterIcon, RotateCcwIcon } from '../common/Icons';
import { SAMPLE_SPECIMENS, type SampleLeafSpecimen } from '../../mocks/sampleLeaves';

interface CameraViewfinderProps {
  onCaptureImage: (imageDataUrl: string, specimenId?: string) => void;
  selectedCropId: string;
  demo: boolean;
}

export const CameraViewfinder: React.FC<CameraViewfinderProps> = ({
  onCaptureImage,
  selectedCropId,
  demo,
}) => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [dragging, setDragging] = useState(false);
  const cameraRequest = useRef(0);
  const isNative = Capacitor.isNativePlatform();

  const handleNativePhoto = async (source: CameraSource) => {
    setCameraError(null);
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        quality: 80,
        width: 1280,
        correctOrientation: true,
        source,
      });

      if (!photo.webPath) {
        throw new Error('No webPath returned from camera.');
      }

      // Fetch webPath and convert to Blob & DataURL
      const res = await fetch(photo.webPath);
      if (!res.ok) {
        throw new Error(`Failed to read photo asset: ${res.statusText}`);
      }
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onCaptureImage(event.target.result as string);
        }
      };
      reader.onerror = () => {
        setCameraError(
          isHi
            ? 'फ़ोटो डेटा को प्रोसेस करने में विफल। कृपया पुनः प्रयास करें।'
            : 'Failed to process captured image. Please try again.'
        );
      };
      reader.readAsDataURL(blob);
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      const msg = String(error?.message || err || '').toLowerCase();
      const code = error?.code;

      // 1. User cancelled the picker: do nothing (not an error)
      if (
        code === 'OS-PLUG-CAMR-0006' ||
        code === 'OS-PLUG-CAMR-0020' ||
        msg.includes('cancel') ||
        msg.includes('user closed')
      ) {
        return;
      }

      // 2. Permission denied
      if (
        code === 'OS-PLUG-CAMR-0003' ||
        code === 'OS-PLUG-CAMR-0005' ||
        msg.includes('permission') ||
        msg.includes('denied')
      ) {
        setCameraError(
          isHi
            ? 'कैमरा या गैलरी की अनुमति अस्वीकार कर दी गई है। कृपया सेटिंग्स में अनुमति दें।'
            : 'Camera or photo gallery permission denied. Please grant permission in app settings.'
        );
        return;
      }

      // 3. Failed conversion or other error
      console.warn('Native photo acquisition error:', err);
      setCameraError(
        isHi
          ? 'फ़ोटो लोड करने में विफल। कृपया पुनः प्रयास करें।'
          : 'Failed to acquire or process photo. Please try again.'
      );
    }
  };

  const stopCamera = React.useCallback(() => {
    cameraRequest.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }, []);

  const startCamera = async () => {
    const request = ++cameraRequest.current;
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        captureInputRef.current?.click();
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
      });

      if (request !== cameraRequest.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = stream;
      setIsCameraActive(true);
    } catch (err: unknown) {
      console.warn('Camera access denied or unavailable:', err);
      setCameraError(
        isHi
          ? 'कैमरा उपलब्ध नहीं है (या अनुमति नहीं दी गई)। कृपया नीचे से फ़ोटो चुनें या तैयार पत्ता परखें।'
          : 'Camera unavailable or permission denied. You can choose a photo instead.'
      );
      setIsCameraActive(false);
    }
  };

  // Stop camera stream when unmounting
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (isCameraActive && videoRef.current) videoRef.current.srcObject = streamRef.current;
  }, [isCameraActive]);

  const takeSnapshot = () => {
    if (!videoRef.current?.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 320;
    canvas.height = videoRef.current.videoHeight || 320;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      stopCamera();
      onCaptureImage(dataUrl);
    }
  };

  const uploadFile = (file?: File) => {
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          stopCamera();
          onCaptureImage(event.target.result as string);
        }
      };
      reader.onerror = () => setCameraError(t('scan.error.invalid_image'));
      reader.readAsDataURL(file);
    }
  };

  const handleSelectSample = (specimen: SampleLeafSpecimen) => {
    stopCamera();
    onCaptureImage(specimen.svgDataUri, specimen.id);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {!demo && (isCameraActive ? (
        <div className="cd-camera w-full">
          <video ref={videoRef} autoPlay playsInline muted />
          <div className="cd-actions">
            <button className="cd-button primary" type="button" onClick={takeSnapshot}><CameraShutterIcon size={20} />{isHi ? 'फ़ोटो लें' : 'Take photo'}</button>
            <button className="cd-button" type="button" onClick={stopCamera}><RotateCcwIcon size={16} />{isHi ? 'रद्द करें' : 'Cancel'}</button>
          </div>
        </div>
      ) : (
        <div className={'cd-capture w-full' + (dragging ? ' dragging' : '')}
          onDragOver={event => { event.preventDefault(); if (!isNative) setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => { event.preventDefault(); setDragging(false); if (!isNative) uploadFile(event.dataTransfer.files[0]); }}>
          <button type="button" className="cd-upload-prompt" onClick={() => isNative ? handleNativePhoto(CameraSource.Photos) : fileInputRef.current?.click()}>
            <CameraShutterIcon size={40} strokeWidth={1.25} /><strong>{t('scan.drop')}</strong><small>{t('scan.dropNote')}</small>
          </button>
          <div className="cd-actions">
            <button type="button" className="cd-button primary" onClick={() => isNative ? handleNativePhoto(CameraSource.Camera) : startCamera()}><CameraShutterIcon size={18} />{t('scan.useCamera')}</button>
            <button type="button" className="cd-button" onClick={() => isNative ? handleNativePhoto(CameraSource.Photos) : fileInputRef.current?.click()}>{t('scan.uploadFile')}</button>
          </div>
          <input hidden ref={captureInputRef} type="file" accept="image/*" capture="environment" onChange={event => { uploadFile(event.target.files?.[0]); event.target.value = ''; }} />
          <input hidden ref={fileInputRef} type="file" accept="image/*" onChange={event => { uploadFile(event.target.files?.[0]); event.target.value = ''; }} />
        </div>
      ))}
      {!demo && cameraError && <p role="alert" className="mt-3 text-sm">{cameraError}</p>}
      {demo && (
        <div className="mt-6 w-full max-w-md border-t border-clay/20 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-serif text-xs font-bold text-soil/80 dark:text-paper/80 uppercase tracking-wider">
              {t('scan.testSpecimens', 'Instant Field Specimens (Offline Vectors):')}
            </span>

          </div>
  
          <div className="flex flex-wrap gap-2">
            {SAMPLE_SPECIMENS.map((specimen) => {
              const isMatchCrop = specimen.cropEn.toLowerCase() === selectedCropId.toLowerCase();
              return (
                <button
                  key={specimen.id}
                  type="button"
                  onClick={() => handleSelectSample(specimen)}
                  className={`text-xs px-2.5 py-1.5 rounded border transition-all text-left flex items-center gap-2 cursor-pointer ${
                    isMatchCrop
                      ? 'border-moss bg-moss/10 text-forest dark:text-moss font-medium'
                      : 'border-clay/30 bg-paper dark:bg-soil/20 text-soil/80 dark:text-paper/80 hover:border-clay/60'
                  }`}
                >
                  <div className="w-5 h-5 rounded overflow-hidden flex-shrink-0 border border-clay/40">
                    <img src={specimen.svgDataUri} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className="font-serif text-[11px] block leading-tight">
                      {isHi ? specimen.cropHi : specimen.cropEn}: {isHi ? specimen.diseaseHi.split('(')[0] : specimen.diseaseEn.split('(')[0]}
                    </span>
                    <span className="text-[9px] font-mono text-clay uppercase">
                      [{specimen.state}]
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
