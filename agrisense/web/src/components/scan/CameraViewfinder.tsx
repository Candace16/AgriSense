import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { CameraShutterIcon, SunDayIcon, RotateCcwIcon } from '../common/Icons';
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(isHi ? 'कैमरा इस ब्राउज़र में समर्थित नहीं है।' : 'Camera is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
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

  const takeSnapshot = () => {
    if (!videoRef.current) return;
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          stopCamera();
          onCaptureImage(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectSample = (specimen: SampleLeafSpecimen) => {
    stopCamera();
    onCaptureImage(specimen.svgDataUri, specimen.id);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Viewfinder Frame */}
      <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden bg-soil/95 border-2 border-forest dark:border-moss shadow-md flex flex-col items-center justify-center">
        {isNative ? (
          <div className="flex flex-col items-center justify-center p-6 text-center text-paper w-full">
            <div className="w-20 h-20 rounded-full border-2 border-dashed border-moss/60 flex items-center justify-center mb-4">
              <SunDayIcon size={36} className="text-marigold opacity-80" />
            </div>
            <p className="font-serif text-base font-medium max-w-xs mb-2">
              {t('scan.reticleGuidance', 'Center the leaf blade inside the reticle')}
            </p>
            <p className="text-xs text-paper/70 font-sans max-w-xs mb-6">
              {isHi
                ? 'बेहतर परिणाम के लिए पत्ती को अच्छी रोशनी में 15–20 सेमी की दूरी से कैमरे के सामने लाएं।'
                : 'For best results, align the leaf blade in natural daylight at 15–20 cm distance.'}
            </p>

            <div className="flex flex-col w-full max-w-xs gap-3">
              <button
                type="button"
                onClick={() => handleNativePhoto(CameraSource.Camera)}
                className="w-full px-5 py-2.5 rounded-lg bg-forest text-paper hover:bg-forest/90 font-serif font-medium text-sm flex items-center justify-center gap-2 border border-moss/40 shadow-sm cursor-pointer active:scale-98 transition-transform"
              >
                <CameraShutterIcon size={18} />
                <span>{isHi ? 'फ़ोटो खींचें (कैमरा)' : 'Take Photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleNativePhoto(CameraSource.Photos)}
                className="w-full px-5 py-2.5 rounded-lg bg-soil/80 hover:bg-soil text-paper font-serif font-medium text-sm flex items-center justify-center gap-2 border border-clay/40 shadow-sm cursor-pointer active:scale-98 transition-transform"
              >
                <span>🖼️</span>
                <span>{isHi ? 'गैलरी से चुनें' : 'Pick from Gallery'}</span>
              </button>
            </div>
          </div>
        ) : isCameraActive ? (
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center text-paper">
            <div className="w-20 h-20 rounded-full border-2 border-dashed border-moss/60 flex items-center justify-center mb-4">
              <SunDayIcon size={36} className="text-marigold opacity-80" />
            </div>
            <p className="font-serif text-base font-medium max-w-xs mb-2">
              {t('scan.reticleGuidance', 'Center the leaf blade inside the reticle')}
            </p>
            <p className="text-xs text-paper/70 font-sans max-w-xs mb-5">
              {isHi
                ? 'बेहतर परिणाम के लिए पत्ती को धूप में 15–20 सेमी की दूरी से कैमरे के सामने लाएं।'
                : 'For best results, align the leaf blade in natural daylight at 15–20 cm distance.'}
            </p>

            {/* Start Live Camera Button */}
            <button
              type="button"
              onClick={startCamera}
              className="px-5 py-2.5 rounded-lg bg-forest text-paper hover:bg-forest/90 font-serif font-medium text-sm flex items-center gap-2 border border-moss/40 shadow-sm cursor-pointer"
            >
              <CameraShutterIcon size={18} />
              <span>{t('scan.useCamera', 'Open Live Camera')}</span>
            </button>
          </div>
        )}

        {/* Circular Reticle Overlay (Active when web camera is rolling) */}
        {!isNative && isCameraActive && (
          <>
            <div className="absolute inset-8 rounded-full border-2 border-dashed border-paper/75 pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none">
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-3 bg-paper/80" />
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0.5 h-3 bg-paper/80" />
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-0.5 bg-paper/80" />
              <span className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-0.5 bg-paper/80" />
            </div>

            {/* Guidance hints bar */}
            <div className="absolute top-3 inset-x-3 flex justify-between gap-1 pointer-events-none">
              <span className="bg-soil/80 text-paper px-2 py-0.5 rounded text-[10px] font-sans">
                {t('scan.lightHint', 'Natural light')}
              </span>
              <span className="bg-soil/80 text-paper px-2 py-0.5 rounded text-[10px] font-sans">
                {t('scan.distanceHint', '15–20 cm')}
              </span>
              <span className="bg-soil/80 text-paper px-2 py-0.5 rounded text-[10px] font-sans">
                {t('scan.blurHint', 'Hold steady')}
              </span>
            </div>

            {/* Shutter Capture Button */}
            <div className="absolute bottom-4 inset-x-0 flex justify-center items-center gap-4">
              <button
                type="button"
                onClick={takeSnapshot}
                className="w-16 h-16 rounded-full bg-paper border-4 border-forest dark:border-moss shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                aria-label="Capture leaf snapshot"
              >
                <div className="w-11 h-11 rounded-full bg-forest dark:bg-moss flex items-center justify-center text-paper">
                  <CameraShutterIcon size={24} />
                </div>
              </button>

              <button
                type="button"
                onClick={stopCamera}
                className="absolute right-6 p-2 rounded-full bg-soil/75 text-paper hover:bg-soil transition-colors cursor-pointer"
                title="Cancel Camera"
              >
                <RotateCcwIcon size={18} />
              </button>
            </div>
          </>
        )}
      </div>

      {cameraError && (
        <div className="mt-3 p-2.5 rounded bg-terracotta/10 border border-terracotta/30 text-terracotta text-xs max-w-sm text-center">
          {cameraError}
        </div>
      )}

      {/* Alternative Input Methods: Browser File Upload (Only on web) */}
      {!isNative && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-lg border border-clay/40 bg-paper dark:bg-soil/30 text-soil dark:text-paper hover:border-forest dark:hover:border-moss font-serif text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-2xs"
          >
            <span>📁</span>
            <span>{t('scan.uploadFile', 'Upload Leaf Photo')}</span>
          </button>
        </div>
      )}

      {demo && (
        <div className="mt-6 w-full max-w-md border-t border-clay/20 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-serif text-xs font-bold text-soil/80 dark:text-paper/80 uppercase tracking-wider">
              {t('scan.testSpecimens', 'Instant Field Specimens (Offline Vectors):')}
            </span>
            <span className="text-[10px] font-mono text-clay">3 Outcome States</span>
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
