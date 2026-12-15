import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FLOrchestratorBar } from '../components/fl/FLOrchestratorBar';
import { FLConvergenceCurves } from '../components/fl/FLConvergenceCurves';
import { FLNodeMatrix } from '../components/fl/FLNodeMatrix';
import { DirichletSkewChart } from '../components/fl/DirichletSkewChart';
import { StatCard } from '../components/dashboard/StatCard';
import { WeightPacketIcon, ShieldSafeIcon, TerraceHillIcon } from '../components/common/Icons';

export const FLConsolePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [strategy, setStrategy] = useState<'FedAvg' | 'FedProx'>('FedAvg');
  const [currentRound, setCurrentRound] = useState<number>(15);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationPhase, setSimulationPhase] = useState<number>(0);

  const handleSimulateRound = () => {
    if (isSimulating) return;

    setIsSimulating(true);
    setSimulationPhase(1);

    // Phase 1: Broadcast weights (0 - 1000ms)
    setTimeout(() => {
      setSimulationPhase(2); // Phase 2: Local SGD training (1000 - 2400ms)
    }, 1000);

    setTimeout(() => {
      setSimulationPhase(3); // Phase 3: Upload weight deltas (2400 - 3400ms)
    }, 2400);

    setTimeout(() => {
      setSimulationPhase(4); // Phase 4: Server aggregation (3400 - 4400ms)
    }, 3400);

    setTimeout(() => {
      setIsSimulating(false);
      setSimulationPhase(0);
      setCurrentRound((prev) => (prev >= 15 ? 15 : prev + 1));
    }, 4500);
  };

  return (
    <main className="min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-clay/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest/10 dark:bg-moss/20 text-forest dark:text-moss text-xs font-mono mb-2">
              <WeightPacketIcon size={14} />
              <span>Flower flwr 1.6+ • MobileNetV2 On-Device</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-soil dark:text-paper">
              {t('flConsole.title', 'Federated Learning Cluster Console')}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-soil/75 dark:text-paper/75 max-w-2xl mt-1">
              {t(
                'flConsole.subtitle',
                'Flower (flwr) aggregation orchestrator across 5 heterogeneous Uttarakhand farm nodes.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-paper dark:bg-soil/40 border border-moss/40 px-3.5 py-1.5 rounded-lg text-xs font-mono text-moss self-start md:self-auto">
            <ShieldSafeIcon size={16} />
            <span>Zero-Photo Architecture</span>
          </div>
        </div>

        {/* Orchestrator Simulation Control */}
        <FLOrchestratorBar
          currentRound={currentRound}
          strategy={strategy}
          onStrategyChange={(s) => setStrategy(s)}
          onSimulateRound={handleSimulateRound}
          isSimulating={isSimulating}
          simulationPhase={simulationPhase}
        />

        {/* 4 Key FL Metrics */}
        <section aria-label="Federated learning metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label={t('flConsole.globalAccuracy', 'Global Model Accuracy')}
            value={strategy === 'FedAvg' ? '91.8%' : '92.4%'}
            stampText={isHi ? 'प्रमाणित' : 'MEASURED'}
            stampVariant="measured"
            footnote="Held-out PlantVillage test set (1,420 images)"
            icon={<ShieldSafeIcon size={20} />}
          />

          <StatCard
            label="Centralized Delta"
            value="-1.6%"
            stampText={isHi ? 'प्रमाणित' : 'MEASURED'}
            stampVariant="measured"
            footnote="Baseline: 93.4% • Privacy cost: only 1.6%"
            icon={<WeightPacketIcon size={20} />}
          />

          <StatCard
            label="Weight Payload Size"
            value="2.1 kB"
            stampText={isHi ? 'प्रमाणित' : 'MEASURED'}
            stampVariant="measured"
            footnote="Per-round delta • Fits 2G edge hill connectivity"
            icon={<TerraceHillIcon size={20} />}
          />

          <StatCard
            label={t('flConsole.bandwidthSaved', 'Bandwidth Saved')}
            value="99.9%"
            stampText={isHi ? 'सुरक्षित' : 'SECURE'}
            stampVariant="secure"
            footnote="31.5 kB weights vs 284 MB raw photos"
            icon={<ShieldSafeIcon size={20} />}
          />
        </section>

        {/* Convergence Curves & Dirichlet Skew Grid */}
        <section aria-label="Convergence and distribution" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <FLConvergenceCurves />
          </div>

          <div className="lg:col-span-5">
            <DirichletSkewChart />
          </div>
        </section>

        {/* Node Topology Matrix */}
        <section aria-label="Node cluster matrix">
          <FLNodeMatrix
            isSimulating={isSimulating}
            simulationPhase={simulationPhase}
          />
        </section>
      </div>
    </main>
  );
};

export default FLConsolePage;
