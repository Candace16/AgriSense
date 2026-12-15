import React from 'react';
import { useTranslation } from 'react-i18next';
import { WarningAlertIcon, ChevronRightIcon } from '../common/Icons';
import { Link } from 'react-router-dom';
import { type DashboardAlert } from '../../mocks/dashboardData';

interface OutbreakAlertCardProps {
  alert: DashboardAlert;
}

export const OutbreakAlertCard: React.FC<OutbreakAlertCardProps> = ({ alert }) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="bg-terracotta/10 border-2 border-terracotta/40 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-terracotta/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-terracotta/20 text-terracotta flex-shrink-0">
            <WarningAlertIcon size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-terracotta text-paper">
                {isHi ? 'प्रकोप चेतावनी' : 'CLUSTER WARNING'}
              </span>
              <span className="text-xs font-mono text-terracotta font-semibold">
                {alert.zone} ({alert.district})
              </span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-soil dark:text-paper mt-0.5">
              {isHi ? alert.diseaseHi : alert.diseaseEn}
            </h2>
            <p className="text-xs italic font-serif text-clay dark:text-clay">
              {alert.pathogen} • {isHi ? alert.cropHi : alert.cropEn}
            </p>
          </div>
        </div>

        {/* Severity Metrics */}
        <div className="flex items-center gap-4 bg-paper dark:bg-soil/50 px-4 py-2 rounded-xl border border-terracotta/30">
          <div>
            <span className="text-[10px] uppercase font-mono text-clay block">
              {isHi ? 'पुष्ट संक्रमण' : 'Detections'}
            </span>
            <span className="font-serif font-bold text-lg text-terracotta">
              {alert.detections} leaves
            </span>
          </div>
          <div className="h-6 w-px bg-clay/20" />
          <div>
            <span className="text-[10px] uppercase font-mono text-clay block">
              {isHi ? 'निगरानी दायरा' : 'Cluster Radius'}
            </span>
            <span className="font-serif font-bold text-lg text-soil dark:text-paper">
              {alert.radiusKm} km
            </span>
          </div>
        </div>
      </div>

      {/* Advisory Text */}
      <div className="mt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <p className="text-xs sm:text-sm font-sans text-soil/90 dark:text-paper/90 leading-relaxed max-w-2xl">
          <strong>{isHi ? 'कृषि परामर्श:' : 'Agronomy Advisory:'}</strong>{' '}
          {isHi ? alert.advisoryHi : alert.advisoryEn}
        </p>

        <Link
          to="/heatmap"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-terracotta text-paper hover:bg-terracotta/90 font-serif text-xs font-semibold flex-shrink-0 cursor-pointer shadow-2xs"
        >
          <span>{isHi ? 'रोग मानचित्र पर देखें' : 'View on Heatmap'}</span>
          <ChevronRightIcon size={14} />
        </Link>
      </div>
    </div>
  );
};
