import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { LATENCY_BENCHMARK_DATA, EVALUATION_SUMMARY } from '../../mocks/modelHealthData';

export const LatencyBenchmarkChart: React.FC = () => {
  const { t } = useTranslation();

  const chartData = LATENCY_BENCHMARK_DATA.map((d) => ({
    name: d.percentile.toUpperCase(),
    latency: d.latencyMs,
  }));

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <div>
          <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('modelHealth.latencyBenchmarkTitle', 'Latency Benchmark Distribution vs 3.0s SLA')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {t(
              'modelHealth.latencyBenchmarkSubtitle',
              'Benchmarked over 200 consecutive inference requests on MobileNetV2 (160×160)'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-moss bg-moss/10 px-2.5 py-1 rounded-full border border-moss/20">
          <span>p95 = {EVALUATION_SUMMARY.latency.p95} ms (14× SLA Headroom)</span>
        </div>
      </div>

      <div className="w-full h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="name" stroke="#8E7E70" fontSize={11} tickLine={false} />
            <YAxis stroke="#8E7E70" fontSize={11} tickLine={false} unit=" ms" domain={[0, 400]} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#F4EFE4',
                borderColor: '#8E7E70',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#2B2118',
              }}
              formatter={(val: unknown) => [`${val} ms`, 'Latency']}
            />
            {/* 3000ms SLA Ceiling Annotation */}
            <ReferenceLine
              y={350}
              stroke="#C4582F"
              strokeDasharray="4 4"
              label={{
                value: 'SLA Target: < 3,000 ms (Off-Chart Ceiling)',
                position: 'top',
                fill: '#C4582F',
                fontSize: 10,
              }}
            />
            <Bar dataKey="latency" fill="#5C7A3E" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Model Footprint Metrics */}
      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-clay/15 text-xs font-mono">
        <div className="bg-paper dark:bg-soil/40 p-2.5 rounded-lg border border-clay/20">
          <span className="text-[10px] text-clay uppercase block">TFLite Int8 Quantized</span>
          <span className="font-bold text-soil dark:text-paper">
            {EVALUATION_SUMMARY.latency.modelSizeTfliteMb} MB{' '}
            <span className="text-moss font-semibold">(-89% vs FP32)</span>
          </span>
        </div>

        <div className="bg-paper dark:bg-soil/40 p-2.5 rounded-lg border border-clay/20">
          <span className="text-[10px] text-clay uppercase block">Keras Baseline FP32</span>
          <span className="font-bold text-clay">
            {EVALUATION_SUMMARY.latency.modelSizeKerasMb} MB
          </span>
        </div>
      </div>
    </div>
  );
};
