import React from 'react';
import { useTranslation } from 'react-i18next';
import { PILOT_NODES, type DashboardNode } from '../../mocks/dashboardData';
import { WeightPacketIcon, TerraceHillIcon, ShieldSafeIcon } from '../common/Icons';

export const NodeClusterStatus: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-4">
        <div>
          <h2 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('dashboard.nodeHealthTitle', 'Federated Node Cluster Status')}
          </h2>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {isHi
              ? '5 सक्रिय ऑन-फार्म नोड्स • केवल 2.1 kB मॉडल भार अपडेट • ज़ीरो फ़ोटो ट्रांसफर'
              : '5 active on-farm nodes • 2.1 kB weight updates only • Zero image transit'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-mono text-moss bg-moss/10 px-2.5 py-1 rounded-full border border-moss/20">
          <ShieldSafeIcon size={14} />
          <span>Local Data Isolation</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PILOT_NODES.map((node: DashboardNode) => (
          <div
            key={node.id}
            className="p-4 rounded-xl border border-clay/25 bg-paper dark:bg-soil/40 space-y-2 hover:border-forest/40 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif font-bold text-sm text-soil dark:text-paper flex items-center gap-1.5">
                <TerraceHillIcon size={16} className="text-moss" />
                <span>{node.name}</span>
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold ${
                  node.status === 'training'
                    ? 'bg-marigold/20 text-marigold animate-pulse'
                    : 'bg-moss/20 text-moss'
                }`}
              >
                {node.status}
              </span>
            </div>

            <div className="text-xs font-sans text-clay flex justify-between">
              <span>
                {node.village}, {node.district}
              </span>
              <span className="font-mono">{node.altitude}</span>
            </div>

            <div className="pt-2 border-t border-clay/15 text-[11px] font-mono flex items-center justify-between text-soil/80 dark:text-paper/80">
              <span className="flex items-center gap-1">
                <WeightPacketIcon size={13} className="text-forest dark:text-moss" />
                <span>{node.localSamples} local samples</span>
              </span>
              <span className="opacity-70">{node.crops.join(', ')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
