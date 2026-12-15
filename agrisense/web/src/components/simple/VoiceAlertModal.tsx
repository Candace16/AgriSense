import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SpeakerVoiceIcon, WarningAlertIcon } from '../common/Icons';
import { ACTIVE_OUTBREAK_ALERT } from '../../mocks/dashboardData';

interface VoiceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VoiceAlertModal: React.FC<VoiceAlertModalProps> = ({ isOpen, onClose }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const alert = ACTIVE_OUTBREAK_ALERT;

  const playAudio = React.useCallback(() => {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();

    const textToSpeak = isHi
      ? `सावधान किसान भाइयों और बहनों। ${alert.zone} में ${alert.diseaseHi} का प्रकोप देखा गया है। ${alert.advisoryHi}`
      : `Regional Alert. In ${alert.zone}, an outbreak of ${alert.diseaseEn} has been recorded. ${alert.advisoryEn}`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = isHi ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.9;

    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  }, [alert.advisoryEn, alert.advisoryHi, alert.diseaseEn, alert.diseaseHi, alert.zone, isHi]);

  useEffect(() => {
    if (isOpen) {
      playAudio();
    } else {
      window.speechSynthesis.cancel();
      // eslint-disable-next-line react/set-state-in-effect
      setIsPlaying(false);
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isOpen, playAudio]);

  const stopAudio = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-soil/75 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-lg bg-paper dark:bg-soil border-4 border-terracotta rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl text-soil dark:text-paper">
        <div className="flex items-center justify-between border-b border-clay/30 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-terracotta/20 text-terracotta">
              <WarningAlertIcon size={32} />
            </div>
            <div>
              <span className="text-xs font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-terracotta text-paper">
                {isHi ? 'ताज़ा रोग चेतावनी' : 'URGENT VALLEY ALERT'}
              </span>
              <h3 className="font-serif text-2xl font-bold mt-1">
                {isHi ? alert.diseaseHi : alert.diseaseEn}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full border border-clay/40 flex items-center justify-center text-lg hover:bg-forest/10 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Advisory Body */}
        <div className="bg-terracotta/10 border-2 border-terracotta/30 rounded-2xl p-4 sm:p-5 text-sm sm:text-base leading-relaxed font-sans">
          <p className="font-medium">
            {isHi ? alert.advisoryHi : alert.advisoryEn}
          </p>
        </div>

        {/* Audio Controls */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={isPlaying ? stopAudio : playAudio}
            className={`flex-1 py-4 px-6 rounded-2xl font-serif text-base font-bold flex items-center justify-center gap-3 cursor-pointer shadow-md transition-all ${
              isPlaying
                ? 'bg-marigold text-soil animate-pulse'
                : 'bg-forest text-paper hover:bg-forest/90'
            }`}
          >
            <SpeakerVoiceIcon size={24} />
            <span>{isPlaying ? (isHi ? 'आवाज़ बंद करें' : 'Stop Audio') : (isHi ? 'दोबारा सुनें' : 'Listen Again')}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-4 px-6 rounded-2xl border-2 border-clay/40 font-serif text-base font-bold hover:bg-forest/5 cursor-pointer"
          >
            {isHi ? 'समझ गया' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
