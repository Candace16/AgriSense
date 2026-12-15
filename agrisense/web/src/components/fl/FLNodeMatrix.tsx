import React from 'react';
import { useTranslation } from 'react-i18next';
import { FL_CLUSTER_NODES, type FLNodeDetail } from '../../mocks/flConsoleData';
import { TerraceHillIcon, WeightPacketIcon } from '../common/Icons';

interface FLNodeMatrixProps {
  isSimulating: boolean;
  simulationPhase: number;
}

export const FLNodeMatrix: React.FC<FLNodeMatrixProps> = ({
  isSimulating,
  simulationPhase,
}) => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div>
        <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
          {t('flConsole.nodeMatrix', 'Farm Node Topology & Contribution')}
        </h3>
        <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
          {isHi
            ? 'उत्तराखंड के 5 पहाड़ी नोड्स की हार्डवेयर विनिर्देश और योगदान भार (n_k / N)'
            : 'Hardware specs, sample volume, and normalized FedAvg contribution weights (n_k / N)'}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-clay/20 text-soil/60 dark:text-paper/60 font-mono uppercase text-[10px]">
              <th className="py-2.5 px-3">Node / Village</th>
              <th className="py-2.5 px-3">Edge Hardware</th>
              <th className="py-2.5 px-3 text-right">Samples (n_k)</th>
              <th className="py-2.5 px-3 text-right">Weight (n_k/N)</th>
              <th className="py-2.5 px-3 text-right">Local Acc</th>
              <th className="py-2.5 px-3 text-right">Bandwidth</th>
              <th className="py-2.5 px-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-clay/15 font-sans">
            {FL_CLUSTER_NODES.map((node: FLNodeDetail) => {
              // If simulating, adjust status based on phase
              let nodeStatusText = isHi ? 'सिंक हुआ' : 'Synced';
              let nodeStatusColor = 'bg-moss/20 text-moss';

              if (isSimulating) {
                if (simulationPhase === 1) {
                  nodeStatusText = isHi ? 'भार प्राप्ति...' : 'Receiving w_t';
                  nodeStatusColor = 'bg-marigold/20 text-marigold animate-pulse';
                } else if (simulationPhase === 2) {
                  nodeStatusText = isHi ? 'प्रशिक्षण (SGD)...' : 'Training (SGD)';
                  nodeStatusColor = 'bg-terracotta/20 text-terracotta animate-pulse';
                } else if (simulationPhase === 3) {
                  nodeStatusText = isHi ? '2.1 kB अपलोड...' : 'Uploading Δw';
                  nodeStatusColor = 'bg-marigold/20 text-marigold animate-pulse';
                } else if (simulationPhase === 4) {
                  nodeStatusText = isHi ? 'एकत्रीकरण...' : 'Aggregating';
                  nodeStatusColor = 'bg-forest/20 text-forest dark:text-moss';
                }
              }

              return (
                <tr
                  key={node.id}
                  className="hover:bg-forest/5 dark:hover:bg-soil/40 transition-colors"
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5 font-serif font-bold text-soil dark:text-paper">
                      <TerraceHillIcon size={14} className="text-moss" />
                      <span>{node.name}</span>
                    </div>
                    <div className="text-[10px] text-clay font-mono">
                      {node.location} ({node.altitude})
                    </div>
                  </td>

                  <td className="py-3 px-3 font-mono text-[11px] text-soil/80 dark:text-paper/80">
                    {node.hardware}
                  </td>

                  <td className="py-3 px-3 font-mono text-right font-bold text-soil dark:text-paper">
                    {node.sampleCount}
                  </td>

                  <td className="py-3 px-3 font-mono text-right text-soil dark:text-paper">
                    {node.contributionPct}%
                  </td>

                  <td className="py-3 px-3 font-mono text-right text-moss font-semibold">
                    {node.localAccuracy}%
                  </td>

                  <td className="py-3 px-3 font-mono text-right text-clay text-[11px]">
                    <span className="flex items-center justify-end gap-1">
                      <WeightPacketIcon size={12} className="text-forest dark:text-moss" />
                      <span>{node.bandwidthTransferred}</span>
                    </span>
                  </td>

                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${nodeStatusColor}`}
                    >
                      {nodeStatusText}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
