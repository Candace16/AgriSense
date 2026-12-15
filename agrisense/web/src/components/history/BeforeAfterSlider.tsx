import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LEAF_BEFORE_SVG, LEAF_AFTER_SVG } from '../../mocks/fieldHistoryData';
import { CheckStampIcon } from '../common/Icons';

export const BeforeAfterSlider: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [sliderPosition, setSliderPosition] = useState<number>(50); // percentage 0 to 100

  return (
    <div className="bg-paper dark:bg-soil/30 border-2 border-forest dark:border-moss rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-clay/20 pb-4">
        <div>
          <h3 className="font-serif text-xl font-bold text-soil dark:text-paper">
            {t('history.beforeAfterTitle', 'Treatment Response: Before & After 7 Days')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {t(
              'history.beforeAfterSubtitle',
              'Drag slider to observe lesion arrest following prescribed Bordeaux mixture application'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-moss bg-moss/10 px-2.5 py-1 rounded-full border border-moss/20">
          <CheckStampIcon size={14} />
          <span>84% Lesion Arrest Rate</span>
        </div>
      </div>

      {/* Comparison Viewport */}
      <div className="relative w-full max-w-md mx-auto aspect-square rounded-2xl overflow-hidden border-2 border-forest/30 dark:border-moss/30 select-none shadow-inner bg-paper">
        {/* After Image (Background) */}
        <img
          src={LEAF_AFTER_SVG}
          alt="After Treatment (Day 7)"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Before Image (Foreground with clip-path based on slider position) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${sliderPosition}%` }}
        >
          <img
            src={LEAF_BEFORE_SVG}
            alt="Before Treatment (Day 0)"
            className="w-full h-full object-cover"
            style={{ width: `${100 / (sliderPosition / 100 || 0.01)}%`, maxWidth: 'none' }}
          />
        </div>

        {/* Vertical Divider Line */}
        <div
          className="absolute inset-y-0 w-0.5 bg-paper dark:bg-soil shadow-[0_0_8px_rgba(0,0,0,0.5)] cursor-ew-resize pointer-events-none"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-forest dark:bg-moss text-paper flex items-center justify-center text-xs font-bold border-2 border-paper shadow-md">
            ↔
          </div>
        </div>

        {/* Left / Right Status Labels */}
        <div className="absolute top-3 left-3 bg-soil/80 text-paper px-2 py-0.5 rounded text-[10px] font-mono tracking-wider backdrop-blur-xs">
          {t('history.beforeLabel', 'Day 0: Active Infection')}
        </div>
        <div className="absolute top-3 right-3 bg-forest/85 text-paper px-2 py-0.5 rounded text-[10px] font-mono tracking-wider backdrop-blur-xs">
          {t('history.afterLabel', 'Day 7: Lesion Arrested')}
        </div>

        {/* Interactive Range Input Overlay */}
        <input
          type="range"
          min="0"
          max="100"
          value={sliderPosition}
          onChange={(e) => setSliderPosition(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
          aria-label="Drag before and after treatment comparison slider"
        />
      </div>

      <div className="pt-2 text-center text-xs font-sans text-soil/80 dark:text-paper/80">
        <span>
          {isHi
            ? 'मुक्तेश्वर प्लॉट 3: आलू की पत्ती पर बोर्डो मिश्रण (1%) छिड़काव के बाद फफूंद का फैलाव रुक गया।'
            : 'Mukteshwar Terrace Plot 3: Fungal sporulation arrested after 1% Bordeaux spray; haulm canopy preserved.'}
        </span>
      </div>
    </div>
  );
};
