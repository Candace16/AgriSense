import React from 'react';
import { useTranslation } from 'react-i18next';
import { type HeatmapHotspot } from '../../mocks/heatmapData';
import { WarningAlertIcon, TerraceHillIcon, ShieldSafeIcon } from '../common/Icons';

interface HotspotDetailCardProps {
  hotspot: HeatmapHotspot | null;
  currentDay: number;
}

export const HotspotDetailCard: React.FC<HotspotDetailCardProps> = ({
  hotspot,
  currentDay,
}) => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  if (!hotspot) {
    return (
      <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-6 shadow-2xs text-center flex flex-col items-center justify-center min-h-[260px]">
        <TerraceHillIcon size={36} className="text-clay/60 mb-3" />
        <h3 className="font-serif text-base font-bold text-soil dark:text-paper mb-1">
          {isHi ? 'प्रकोप केंद्र चुनें' : 'Select a Hotspot on the Map'}
        </h3>
        <p className="text-xs text-soil/70 dark:text-paper/70 font-sans max-w-xs">
          {isHi
            ? 'किसी भी वृत्त पर क्लिक करके उस घाटी के रोग प्रसार, संक्रमित पत्तों और कृषि सलाह का विवरण देखें।'
            : 'Click on any cluster circle to inspect valley detections, pathogen transmission rate, and agronomist containment advice.'}
        </p>
      </div>
    );
  }

  const dayIndex = Math.min(Math.max(currentDay - 1, 0), 29);
  const currentDetections = hotspot.timelineDetections[dayIndex] || 0;

  return (
    <div className="bg-paper dark:bg-soil/40 border-2 border-forest dark:border-moss rounded-2xl p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="border-b border-clay/20 pb-4">
        <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
          <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-clay/20 text-soil dark:text-paper">
            {isHi ? hotspot.cropHi : hotspot.cropEn}
          </span>

          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold ${
              hotspot.severity === 'high'
                ? 'bg-terracotta/20 text-terracotta border border-terracotta/40'
                : 'bg-marigold/20 text-soil dark:text-marigold border border-marigold/40'
            }`}
          >
            {hotspot.severity} alert
          </span>
        </div>

        <h3 className="font-serif text-xl sm:text-2xl font-bold text-soil dark:text-paper leading-tight">
          {isHi ? hotspot.nameHi : hotspot.nameEn}
        </h3>
        <p className="text-xs font-serif italic text-clay mt-0.5">
          {isHi ? hotspot.diseaseHi : hotspot.diseaseEn} ({hotspot.pathogen})
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-forest/5 dark:bg-soil/60 p-2.5 rounded-xl border border-clay/20">
          <span className="text-[10px] uppercase font-mono text-clay block">
            {t('heatmap.detections', 'Cases (Day ' + currentDay + ')')}
          </span>
          <span className="font-serif text-lg font-bold text-soil dark:text-paper">
            {currentDetections}
          </span>
        </div>

        <div className="bg-forest/5 dark:bg-soil/60 p-2.5 rounded-xl border border-clay/20">
          <span className="text-[10px] uppercase font-mono text-clay block">
            {t('heatmap.radius', 'Advisory')}
          </span>
          <span className="font-serif text-lg font-bold text-soil dark:text-paper">
            {hotspot.radiusKm} km
          </span>
        </div>

        <div className="bg-forest/5 dark:bg-soil/60 p-2.5 rounded-xl border border-clay/20">
          <span className="text-[10px] uppercase font-mono text-clay block">
            {t('heatmap.altitude', 'Altitude')}
          </span>
          <span className="font-serif text-lg font-bold text-soil dark:text-paper">
            {hotspot.altitude}
          </span>
        </div>
      </div>

      {/* Advisory Text */}
      <div className="bg-terracotta/5 border border-terracotta/20 rounded-xl p-3.5 space-y-1">
        <span className="text-xs font-serif font-bold text-terracotta flex items-center gap-1.5">
          <WarningAlertIcon size={14} />
          <span>{t('heatmap.advisory', 'Containment Advisory')}:</span>
        </span>
        <p className="text-xs font-sans text-soil/90 dark:text-paper/90 leading-relaxed">
          {isHi ? hotspot.advisoryHi : hotspot.advisoryEn}
        </p>
      </div>

      {/* Privacy guarantee stamp */}
      <div className="pt-2 text-[10px] font-mono text-clay flex items-center gap-1.5 border-t border-clay/15">
        <ShieldSafeIcon size={12} className="text-moss flex-shrink-0" />
        <span>{t('heatmap.privacyBadge', '2.5 km coordinate fuzzing active')}</span>
      </div>
    </div>
  );
};
