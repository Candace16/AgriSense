import React from 'react';
import { useTranslation } from 'react-i18next';
import { type FieldHistoryEntry } from '../../mocks/fieldHistoryData';
import { CheckStampIcon, TerraceHillIcon } from '../common/Icons';

interface ScanTimelineFeedProps {
  entries: FieldHistoryEntry[];
}

export const ScanTimelineFeed: React.FC<ScanTimelineFeedProps> = ({ entries }) => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex justify-between items-center border-b border-clay/20 pb-3">
        <div>
          <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('history.timelineTitle', 'Chronological Field Scan Journal')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {entries.length} {isHi ? 'प्रविष्टियां दर्ज' : 'logged plot observations'}
          </p>
        </div>
        <span className="text-[11px] font-mono text-clay">Audited Field Ledger</span>
      </div>

      <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-6 before:w-0.5 before:bg-clay/20">
        {entries.map((entry) => {
          const isRecovered = entry.status === 'recovered';
          const isHealthy = entry.status === 'healthy';

          return (
            <div
              key={entry.id}
              className="relative pl-12 flex flex-col sm:flex-row gap-4 items-start justify-between p-4 rounded-xl border border-clay/25 bg-paper dark:bg-soil/40 hover:border-forest/40 transition-colors"
            >
              {/* Timeline Bullet Node */}
              <div
                className={`absolute left-4.5 top-5 w-3.5 h-3.5 rounded-full border-2 border-paper dark:border-soil ${
                  isRecovered || isHealthy ? 'bg-moss' : 'bg-terracotta'
                }`}
              />

              {/* Left Side: Thumbnail & Disease Diagnosis */}
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-lg overflow-hidden border border-clay/30 bg-soil/5 flex-shrink-0">
                  <img
                    src={entry.thumbnailSvg}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono uppercase font-bold px-1.5 py-0.2 rounded bg-clay/15 text-soil dark:text-paper">
                      {isHi ? entry.cropHi : entry.cropEn}
                    </span>
                    <span className="font-serif font-bold text-sm text-soil dark:text-paper">
                      {isHi ? entry.diseaseHi : entry.diseaseEn}
                    </span>
                    <span className="text-xs font-mono font-semibold text-soil/70 dark:text-paper/70">
                      ({Math.round(entry.confidence * 100)}%)
                    </span>
                  </div>

                  <div className="text-[11px] font-mono text-clay flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <TerraceHillIcon size={12} className="text-moss" />
                      <span>{entry.plotName}</span>
                    </span>
                    <span>•</span>
                    <span>{entry.date}</span>
                  </div>

                  {/* Treatment Application Record */}
                  <div className="pt-2 text-xs font-sans text-soil/90 dark:text-paper/90 space-y-1">
                    <p className="text-[11px] text-clay font-mono">
                      <strong>{t('history.treatmentApplied', 'Treatment')}:</strong>{' '}
                      {entry.treatmentApplied}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Side: Agronomist Sign-Off */}
              {entry.agronomistSignOff && (
                <div className="sm:self-center flex-shrink-0 bg-forest/5 dark:bg-soil/60 px-3 py-1.5 rounded-lg border border-forest/20 text-[11px] font-mono text-moss flex items-center gap-1.5">
                  <CheckStampIcon size={13} />
                  <span>{entry.agronomistSignOff}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
