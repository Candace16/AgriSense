import React from 'react';
import { useTranslation } from 'react-i18next';
import { RECENT_DASHBOARD_SCANS, type DashboardScanItem } from '../../mocks/dashboardData';
import { CheckStampIcon } from '../common/Icons';

export const RecentScansFeed: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1 mb-5">
        <div>
          <h2 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('dashboard.recentScansTitle', 'Recent Field Inferences')}
          </h2>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {t(
              'dashboard.recentScansSubtitle',
              'Aggregated pathology telemetry without transmitting photographs'
            )}
          </p>
        </div>
        <span className="text-[11px] font-mono text-clay self-start sm:self-auto">
          Live On-Device Log
        </span>
      </div>

      <div className="divide-y divide-clay/15 overflow-x-auto">
        {RECENT_DASHBOARD_SCANS.map((scan: DashboardScanItem) => {
          const confidencePct = Math.round(scan.confidence * 100);

          return (
            <div
              key={scan.id}
              className="py-3.5 flex items-center justify-between gap-4 hover:bg-forest/5 dark:hover:bg-soil/20 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-clay/30 bg-soil/5 flex-shrink-0">
                  <img
                    src={scan.thumbnailSvg}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-clay/15 text-soil dark:text-paper">
                      {isHi ? scan.cropHi : scan.cropEn}
                    </span>
                    <span className="font-serif text-sm font-bold text-soil dark:text-paper">
                      {isHi ? scan.diseaseHi : scan.diseaseEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-sans text-clay mt-0.5">
                    <span>
                      {scan.village}, {scan.district} ({scan.altitude})
                    </span>
                    <span>•</span>
                    <span>{scan.timestamp}</span>
                  </div>
                </div>
              </div>

              {/* Right Side: Confidence & Validation */}
              <div className="flex flex-col items-end flex-shrink-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono font-bold text-soil dark:text-paper">
                    {confidencePct}%
                  </span>
                  <div className="w-16 h-1.5 bg-clay/20 rounded-full overflow-hidden hidden sm:block">
                    <div
                      className="h-full bg-forest dark:bg-moss rounded-full"
                      style={{ width: `${confidencePct}%` }}
                    />
                  </div>
                </div>

                {scan.confirmedBy ? (
                  <span className="text-[10px] font-mono text-moss flex items-center gap-0.5 mt-0.5">
                    <CheckStampIcon size={12} />
                    <span>{scan.confirmedBy}</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-clay opacity-80 mt-0.5">
                    {t('dashboard.pendingReview', 'Field review pending')}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
