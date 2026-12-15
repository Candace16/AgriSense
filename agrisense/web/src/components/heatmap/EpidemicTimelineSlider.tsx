import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcwIcon } from '../common/Icons';

interface EpidemicTimelineSliderProps {
  currentDay: number;
  onDayChange: (day: number) => void;
  totalRegionalDetections: number;
}

export const EpidemicTimelineSlider: React.FC<EpidemicTimelineSliderProps> = ({
  currentDay,
  onDayChange,
  totalRegionalDetections,
}) => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isPlaying) {
      interval = setInterval(() => {
        onDayChange(currentDay >= 30 ? 1 : currentDay + 1);
      }, 450);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, currentDay, onDayChange]);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  return (
    <div className="bg-paper dark:bg-soil/40 border border-clay/30 rounded-2xl p-5 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <span className="font-serif text-sm font-bold text-soil dark:text-paper block">
            {t('heatmap.timeSlider', '30-Day Epidemic Spread Simulation')}
          </span>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {isHi
              ? 'मानसून की ठंडी हवाओं के साथ बीजाणुओं के प्रसार का अध्ययन'
              : 'Tracking pathogen spore dispersal as cool mountain monsoon winds progress'}
          </p>
        </div>

        {/* Day Indicator & Total Cases Badge */}
        <div className="flex items-center gap-3">
          <div className="bg-forest/10 dark:bg-moss/20 px-3 py-1 rounded-lg border border-forest/20 text-xs font-mono text-forest dark:text-moss font-semibold">
            <span>{t('heatmap.day', 'Day')} {currentDay} / 30</span>
          </div>

          <div className="bg-terracotta/10 px-3 py-1 rounded-lg border border-terracotta/20 text-xs font-mono text-terracotta font-bold">
            <span>{totalRegionalDetections} {isHi ? 'पुष्ट संक्रमण' : 'active detections'}</span>
          </div>
        </div>
      </div>

      {/* Slider & Controls */}
      <div className="flex items-center gap-4">
        {/* Play/Pause Button */}
        <button
          type="button"
          onClick={togglePlay}
          className={`px-4 py-2 rounded-lg font-serif text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-2xs ${
            isPlaying
              ? 'bg-marigold text-soil'
              : 'bg-forest text-paper hover:bg-forest/90'
          }`}
        >
          <span>{isPlaying ? '⏸' : '▶'}</span>
          <span>{isPlaying ? t('heatmap.pause', 'Pause') : t('heatmap.play', 'Simulate Spread')}</span>
        </button>

        {/* Range Slider */}
        <div className="flex-1 flex items-center gap-2">
          <span className="text-[10px] font-mono text-clay">D1</span>
          <input
            type="range"
            min={1}
            max={30}
            value={currentDay}
            onChange={(e) => {
              setIsPlaying(false);
              onDayChange(Number(e.target.value));
            }}
            className="w-full accent-forest dark:accent-moss cursor-pointer"
          />
          <span className="text-[10px] font-mono text-clay">D30</span>
        </div>

        {/* Reset to Day 1 */}
        <button
          type="button"
          onClick={() => {
            setIsPlaying(false);
            onDayChange(1);
          }}
          className="p-2 rounded-lg border border-clay/30 hover:border-forest text-soil dark:text-paper hover:bg-forest/5 cursor-pointer transition-colors"
          title="Reset to Day 1"
        >
          <RotateCcwIcon size={16} />
        </button>
      </div>
    </div>
  );
};
