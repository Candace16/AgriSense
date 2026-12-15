import React from 'react';
import { useTranslation } from 'react-i18next';
import { WeightPacketIcon, ShieldSafeIcon } from '../common/Icons';

interface FLOrchestratorBarProps {
  currentRound: number;
  strategy: 'FedAvg' | 'FedProx';
  onStrategyChange: (strategy: 'FedAvg' | 'FedProx') => void;
  onSimulateRound: () => void;
  isSimulating: boolean;
  simulationPhase: number; // 0 (idle), 1 (broadcast), 2 (local train), 3 (delta upload), 4 (aggregate)
}

export const FLOrchestratorBar: React.FC<FLOrchestratorBarProps> = ({
  currentRound,
  strategy,
  onStrategyChange,
  onSimulateRound,
  isSimulating,
  simulationPhase,
}) => {
  const { t } = useTranslation();

  const phaseMessages = [
    t('flConsole.ready', 'Idle / Ready for Round'),
    t('flConsole.phase1', '1. Server broadcasts global weights w_t to 5 nodes'),
    t('flConsole.phase2', '2. Nodes run 5 local epochs of SGD on private photos'),
    t('flConsole.phase3', '3. Nodes send 2.1 kB weight delta vectors Δw_i'),
    t('flConsole.phase4', '4. Server aggregates weights via FedAvg / FedProx'),
  ];

  return (
    <div className="bg-paper dark:bg-soil/40 border-2 border-forest dark:border-moss rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
      {/* Top Controls Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-clay/20 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-forest/15 dark:bg-moss/20 text-forest dark:text-moss">
              Flower flwr 1.6+
            </span>
            <span className="text-xs font-mono text-clay">
              Uttarakhand Pilot Cluster • 5 Clients
            </span>
          </div>

          <h2 className="font-serif text-2xl font-bold text-soil dark:text-paper">
            {t('flConsole.currentRound', 'Active Aggregation Round')}:{' '}
            <span className="text-forest dark:text-moss">{currentRound} / 15</span>
          </h2>
        </div>

        {/* Strategy Selector & Simulation Trigger */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-paper dark:bg-soil/60 border border-clay/30 rounded-lg p-0.5 text-xs font-serif">
            <button
              type="button"
              disabled={isSimulating}
              onClick={() => onStrategyChange('FedAvg')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                strategy === 'FedAvg'
                  ? 'bg-forest text-paper shadow-2xs'
                  : 'text-soil/70 dark:text-paper/70 hover:text-soil'
              }`}
            >
              FedAvg
            </button>
            <button
              type="button"
              disabled={isSimulating}
              onClick={() => onStrategyChange('FedProx')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                strategy === 'FedProx'
                  ? 'bg-forest text-paper shadow-2xs'
                  : 'text-soil/70 dark:text-paper/70 hover:text-soil'
              }`}
            >
              FedProx (μ=0.01)
            </button>
          </div>

          <button
            type="button"
            disabled={isSimulating}
            onClick={onSimulateRound}
            className={`px-4 py-2 rounded-lg font-serif text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all shadow-sm ${
              isSimulating
                ? 'bg-marigold text-soil animate-pulse cursor-not-allowed'
                : 'bg-forest text-paper hover:bg-forest/90 hover:scale-[1.02]'
            }`}
          >
            <WeightPacketIcon size={16} />
            <span>
              {isSimulating
                ? t('flConsole.aggregating', 'Aggregating Weight Vectors...')
                : t('flConsole.triggerRound', 'Trigger Training Round')}
            </span>
          </button>
        </div>
      </div>

      {/* 4-Phase Federated Workflow Banner */}
      <div className="bg-forest/5 dark:bg-soil/50 p-4 rounded-xl border border-clay/20 space-y-2">
        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-forest dark:text-moss font-bold flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isSimulating ? 'bg-marigold animate-ping' : 'bg-moss'
              }`}
            />
            <span>{phaseMessages[simulationPhase]}</span>
          </span>
          <span className="text-clay">
            {isSimulating ? `Phase ${simulationPhase}/4` : 'Ready'}
          </span>
        </div>

        {/* Step indicator bar */}
        <div className="grid grid-cols-4 gap-2 pt-1">
          {[1, 2, 3, 4].map((step) => {
            const isCompleted = simulationPhase > step;
            const isCurrent = simulationPhase === step;

            return (
              <div
                key={step}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isCompleted
                    ? 'bg-forest dark:bg-moss'
                    : isCurrent
                    ? 'bg-marigold animate-pulse'
                    : 'bg-clay/25'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Network Assurance Footnote */}
      <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-soil/70 dark:text-paper/70 gap-2 pt-1">
        <span className="flex items-center gap-1 text-moss font-semibold">
          <ShieldSafeIcon size={14} />
          <span>Local Image Isolation: Zero photographs transmitted to aggregator</span>
        </span>
        <span className="bg-soil/5 dark:bg-soil/60 px-2 py-0.5 rounded">
          Bandwidth: <strong>2.1 kB weight deltas</strong> vs 284 MB raw photos (<strong>99.9% bandwidth saving</strong>)
        </span>
      </div>
    </div>
  );
};
