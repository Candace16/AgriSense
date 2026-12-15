import React, { useState } from 'react';
import { useDataMode } from '../api/mode';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { VoiceAlertModal } from '../components/simple/VoiceAlertModal';
import { KvkHelplineModal } from '../components/simple/KvkHelplineModal';
import {
  CameraShutterIcon,
  SpeakerVoiceIcon,
  TerraceHillIcon,
  WheatIcon,
  PotatoIcon,
  LeafIcon,
} from '../components/common/Icons';
import { Stamp } from '../components/common/Stamp';
import { SAMPLE_SPECIMENS } from '../mocks/sampleLeaves';
import { DISEASE_DATABASE } from '../mocks/diseaseKnowledge';

export const SimpleModePage: React.FC<{ onLeaveSimpleMode?: () => void }> = ({ onLeaveSimpleMode }) => {
  const [mode] = useDataMode();
  const demo = mode === 'demo';
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [isAlertModalOpen, setIsAlertModalOpen] = useState<boolean>(false);
  const [isKvkModalOpen, setIsKvkModalOpen] = useState<boolean>(false);
  const [selectedLeafId, setSelectedLeafId] = useState<string>('specimen-potato-blight');
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  // Active specimen & disease record
  const currentSpecimen =
    SAMPLE_SPECIMENS.find((s) => s.id === selectedLeafId) || SAMPLE_SPECIMENS[1];

  let diseaseKey = 'potato-late-blight';
  if (selectedLeafId === 'specimen-wheat-rust') diseaseKey = 'wheat-rust';
  else if (selectedLeafId === 'specimen-tomato-healthy') diseaseKey = 'healthy';

  const disease = DISEASE_DATABASE[diseaseKey] || DISEASE_DATABASE['potato-late-blight'];

  const handleReadAloud = () => {
    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      return;
    }

    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    let textToSpeak = '';
    if (currentSpecimen.state === 'healthy') {
      textToSpeak = isHi
        ? 'पत्ती पूरी तरह स्वस्थ है। किसी भी बीमारी के लक्षण नहीं मिले हैं। जैविक खाद और जीवामृत का प्रयोग जारी रखें।'
        : 'The leaf is healthy. No disease detected. Continue normal organic care.';
    } else {
      textToSpeak = isHi
        ? `पत्ती में ${disease.nameHi} के लक्षण हैं। जैविक उपचार: ${disease.organic.nameHi}। मात्रा: ${disease.organic.dosageHi}। समय: ${disease.organic.timingHi}। रासायनिक उपचार: ${disease.chemical.nameHi}। मात्रा: ${disease.chemical.dosageHi}।`
        : `Detected ${disease.nameEn}. Recommended organic treatment: ${disease.organic.nameEn}. Dosage: ${disease.organic.dosageEn}. Chemical spray: ${disease.chemical.nameEn}. Dosage: ${disease.chemical.dosageEn}.`;
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = isHi ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.9;

    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);

    window.speechSynthesis.speak(utterance);
    setIsPlayingAudio(true);
  };

  return (
    <main className="min-h-screen bg-paper dark:bg-soil text-soil dark:text-paper pb-24 px-4 sm:px-6 pt-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Simple Mode Header */}
        <div className="flex justify-between items-center bg-paper dark:bg-soil/60 border-2 border-forest dark:border-moss rounded-2xl p-4 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-forest dark:bg-moss animate-pulse" />
              <span className="font-mono text-xs font-bold text-forest dark:text-moss uppercase">
                {t('simple.tagline', 'Kisan Sahayak • Audio Guidance')}
              </span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-extrabold mt-0.5">
              {t('simple.title', 'Simple Farmer Portal')}
            </h1>
          </div>

          <Link
            to="/scan"
            onClick={onLeaveSimpleMode}
            className="px-4 py-2 rounded-xl bg-forest/10 hover:bg-forest/20 text-forest dark:text-moss font-serif text-xs font-bold border border-forest/30 transition-colors"
          >
            {t('simple.returnToStandard', 'Switch to Standard Mode')}
          </Link>
        </div>

        {/* 3 GIANT TOUCH ACTION CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Check Leaf */}
          <Link
            to="/scan"
            onClick={onLeaveSimpleMode}
            className="p-6 rounded-3xl bg-paper dark:bg-soil/40 border-4 border-forest dark:border-moss hover:bg-forest/5 flex flex-col justify-between min-h-[160px] shadow-md transition-transform hover:scale-[1.02] active:scale-95"
          >
            <div className="w-14 h-14 rounded-2xl bg-forest dark:bg-moss text-paper flex items-center justify-center mb-3">
              <CameraShutterIcon size={32} />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight">
                {t('simple.scanLeaf', 'Check Leaf Photo')}
              </h2>
              <p className="text-xs font-sans text-clay mt-1">
                {t('simple.scanLeafDesc', 'Take photo or pick leaf for 3-second diagnosis')}
              </p>
            </div>
          </Link>

          {demo && (
            <button
              type="button"
              onClick={() => setIsAlertModalOpen(true)}
              className="p-6 rounded-3xl bg-paper dark:bg-soil/40 border-4 border-terracotta hover:bg-terracotta/5 flex flex-col justify-between min-h-[160px] shadow-md transition-transform hover:scale-[1.02] active:scale-95 text-left cursor-pointer"
            >
              <div className="w-14 h-14 rounded-2xl bg-terracotta text-paper flex items-center justify-center mb-3">
                <SpeakerVoiceIcon size={32} />
              </div>
              <div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight">
                  {t('simple.listenAlerts', 'Listen to Valley Alerts')}
                </h2>
                <p className="text-xs font-sans text-clay mt-1">
                  {t('simple.listenAlertsDesc', 'Audio alerts on outbreaks in nearby valleys')}
                </p>
              </div>
            </button>
          )}

          {/* Card 3: Call KVK Agronomist */}
          <button
            type="button"
            onClick={() => setIsKvkModalOpen(true)}
            className="p-6 rounded-3xl bg-paper dark:bg-soil/40 border-4 border-marigold hover:bg-marigold/5 flex flex-col justify-between min-h-[160px] shadow-md transition-transform hover:scale-[1.02] active:scale-95 text-left cursor-pointer"
          >
            <div className="w-14 h-14 rounded-2xl bg-marigold text-soil flex items-center justify-center mb-3">
              <TerraceHillIcon size={32} />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight">
                {t('simple.callAgronomist', 'Call KVK Agronomist')}
              </h2>
              <p className="text-xs font-sans text-clay mt-1">
                {t('simple.callAgronomistDesc', 'Free helpline assistance from Mukteshwar KVK')}
              </p>
            </div>
          </button>
        </div>

        {demo && (
          <div className="bg-paper dark:bg-soil/40 border-2 border-clay/30 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-serif text-lg font-bold">
                {isHi ? 'पत्ती चुनकर तुरंत परखें:' : 'Touch a Leaf to Test Instantly:'}
              </h3>
              <span className="text-xs font-mono text-clay">One-Touch Test</span>
            </div>
  
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'specimen-potato-blight', labelHi: 'आलू (झुलसा)', labelEn: 'Potato (Blight)', Icon: PotatoIcon },
                { id: 'specimen-wheat-rust', labelHi: 'गेहूं (रतुआ)', labelEn: 'Wheat (Rust)', Icon: WheatIcon },
                { id: 'specimen-tomato-healthy', labelHi: 'स्वस्थ पत्ती', labelEn: 'Healthy Leaf', Icon: LeafIcon },
              ].map((btn) => {
                const isSelected = selectedLeafId === btn.id;
                const Icon = btn.Icon;
  
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setSelectedLeafId(btn.id)}
                    className={`p-4 rounded-2xl border-3 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-forest dark:border-moss bg-forest/10 dark:bg-moss/20 shadow-sm scale-105'
                        : 'border-clay/30 bg-paper dark:bg-soil/50 hover:border-clay/60'
                    }`}
                  >
                    <Icon size={32} className={isSelected ? 'text-forest dark:text-moss' : 'text-clay'} />
                    <span className="font-serif font-bold text-xs sm:text-sm text-center">
                      {isHi ? btn.labelHi : btn.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
  
            {/* GIANT DIAGNOSIS RESULT CARD WITH AUDIO */}
            <div className="mt-4 p-5 sm:p-7 rounded-2xl border-3 border-forest dark:border-moss bg-paper dark:bg-soil/60 space-y-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-clay/20 pb-4">
                <div className="flex items-center gap-4">
                  <div className="w-18 h-18 rounded-2xl overflow-hidden border-2 border-clay/40 bg-soil/5 flex-shrink-0">
                    <img
                      src={currentSpecimen.svgDataUri}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold uppercase px-2 py-0.5 rounded bg-clay/20">
                        {isHi ? currentSpecimen.cropHi : currentSpecimen.cropEn}
                      </span>
                      <Stamp variant="confirmed" size="sm">
                        {isHi ? 'पुष्ट' : 'CONFIRMED'}
                      </Stamp>
                    </div>
                    <h4 className="font-serif text-2xl sm:text-3xl font-extrabold text-soil dark:text-paper">
                      {isHi ? currentSpecimen.diseaseHi : currentSpecimen.diseaseEn}
                    </h4>
                  </div>
                </div>
  
                {/* GIANT AUDIO READ ALOUD BUTTON */}
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className={`w-full sm:w-auto px-6 py-3.5 rounded-2xl font-serif text-base font-bold flex items-center justify-center gap-2.5 shadow-md cursor-pointer transition-all ${
                    isPlayingAudio
                      ? 'bg-marigold text-soil animate-pulse'
                      : 'bg-forest text-paper hover:bg-forest/90'
                  }`}
                >
                  <SpeakerVoiceIcon size={24} />
                  <span>
                    {isPlayingAudio
                      ? (isHi ? 'आवाज़ रोकें' : 'Stop Audio')
                      : (isHi ? 'बोलकर बताएं (आवाज़)' : 'Read Aloud (Voice)')}
                  </span>
                </button>
              </div>
  
              {/* SIMPLIFIED 2-BULLET TREATMENT ADVICE */}
              <div className="space-y-3 font-sans text-sm sm:text-base leading-relaxed">
                <div className="p-4 rounded-xl bg-moss/10 border-2 border-moss/30 space-y-1">
                  <span className="font-serif font-bold text-forest dark:text-moss block text-lg">
                    🌿 1. {isHi ? 'देशी / जैविक दवा:' : 'Organic Remedy:'}
                  </span>
                  <p className="font-medium">
                    {isHi ? disease.organic.nameHi : disease.organic.nameEn} —{' '}
                    <span className="text-forest dark:text-moss font-bold">
                      {isHi ? disease.organic.dosageHi : disease.organic.dosageEn}
                    </span>
                  </p>
                  <p className="text-xs text-clay">
                    {isHi ? disease.organic.timingHi : disease.organic.timingEn}
                  </p>
                </div>
  
                {currentSpecimen.state !== 'healthy' && (
                  <div className="p-4 rounded-xl bg-terracotta/10 border-2 border-terracotta/30 space-y-1">
                    <span className="font-serif font-bold text-terracotta block text-lg">
                      🔬 2. {isHi ? 'रासायनिक दवा (यदि रोग ज्यादा हो):' : 'Chemical Spray (If Severe):'}
                    </span>
                    <p className="font-medium">
                      {isHi ? disease.chemical.nameHi : disease.chemical.nameEn} —{' '}
                      <span className="text-terracotta font-bold">
                        {isHi ? disease.chemical.dosageHi : disease.chemical.dosageEn}
                      </span>
                    </p>
                    <p className="text-xs text-clay">
                      {isHi ? disease.chemical.precautionsHi : disease.chemical.precautionsEn}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 24x7 Emergency Kisan Helpline Call Bar */}
        <div className="bg-soil text-paper p-5 rounded-3xl flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left shadow-lg">
          <div>
            <span className="font-mono text-xs text-marigold uppercase tracking-wider block">
              {t('simple.emergencyHelpline', 'KVK Toll-Free Helpline: 1800-180-1551')}
            </span>
            <p className="text-xs text-paper/70 font-sans mt-0.5">
              {isHi
                ? 'मुक्तेश्वर और चमोली कृषि विज्ञान केंद्र के विशेषज्ञों से सीधे फोन पर बात करें'
                : 'Direct line to Mukteshwar & Chamoli Krishi Vigyan Kendra agronomists'}
            </p>
          </div>

          <a
            href="tel:18001801551"
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-forest hover:bg-forest/90 text-paper font-serif font-bold text-sm shadow-md"
          >
            📞 {isHi ? '1800-180-1551 पर कॉल करें' : 'Call 1800-180-1551'}
          </a>
        </div>
      </div>

      {/* Outbreak Voice Modal */}
      {demo && (
        <VoiceAlertModal
          isOpen={isAlertModalOpen}
          onClose={() => setIsAlertModalOpen(false)}
        />
      )}

      {/* KVK Helpline Modal */}
      <KvkHelplineModal
        isOpen={isKvkModalOpen}
        onClose={() => setIsKvkModalOpen(false)}
      />
    </main>
  );
};

export default SimpleModePage;
