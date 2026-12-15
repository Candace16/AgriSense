import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { FL_CONVERGENCE_HISTORY } from '../../mocks/flConsoleData';

export const FLConvergenceCurves: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [metricView, setMetricView] = useState<'accuracy' | 'loss'>('accuracy');

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('flConsole.convergenceCurves', '15-Round Convergence History')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {isHi
              ? 'केंद्रीकृत आधार रेखा (93.4%) बनाम फेडरेटेड प्रशिक्षण की तुलना'
              : 'Comparing FedAvg & FedProx against Centralized Baseline (93.4%)'}
          </p>
        </div>

        {/* Metric Toggle */}
        <div className="flex items-center bg-paper dark:bg-soil/50 border border-clay/30 rounded-lg p-0.5 text-xs font-serif self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMetricView('accuracy')}
            className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
              metricView === 'accuracy'
                ? 'bg-forest text-paper shadow-2xs'
                : 'text-soil/70 dark:text-paper/70 hover:text-soil'
            }`}
          >
            {isHi ? 'सटीकता (%)' : 'Accuracy (%)'}
          </button>
          <button
            type="button"
            onClick={() => setMetricView('loss')}
            className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
              metricView === 'loss'
                ? 'bg-forest text-paper shadow-2xs'
                : 'text-soil/70 dark:text-paper/70 hover:text-soil'
            }`}
          >
            {isHi ? 'हानि (Loss)' : 'Loss (Entropy)'}
          </button>
        </div>
      </div>

      {/* Chart */}
      <div className="w-full h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={FL_CONVERGENCE_HISTORY} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="round" stroke="#8E7E70" fontSize={11} tickLine={false} label={{ value: 'Round', position: 'insideBottomRight', offset: -5, fontSize: 10 }} />
            <YAxis
              stroke="#8E7E70"
              fontSize={11}
              tickLine={false}
              domain={metricView === 'accuracy' ? [50, 100] : [0, 2.0]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#F4EFE4',
                borderColor: '#8E7E70',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#2B2118',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />

            {metricView === 'accuracy' ? (
              <>
                <Line
                  type="monotone"
                  dataKey="fedAvgAccuracy"
                  name={isHi ? 'FedAvg सटीकता' : 'FedAvg Accuracy'}
                  stroke="#C4582F"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="fedProxAccuracy"
                  name={isHi ? 'FedProx सटीकता (μ=0.01)' : 'FedProx Accuracy (μ=0.01)'}
                  stroke="#5C7A3E"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="centralizedBaseline"
                  name={isHi ? 'केंद्रीकृत बेसलाइन (93.4%)' : 'Centralized Baseline (93.4%)'}
                  stroke="#2B2118"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                />
              </>
            ) : (
              <>
                <Line
                  type="monotone"
                  dataKey="fedAvgLoss"
                  name={isHi ? 'FedAvg हानि' : 'FedAvg Loss'}
                  stroke="#C4582F"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="fedProxLoss"
                  name={isHi ? 'FedProx हानि' : 'FedProx Loss'}
                  stroke="#5C7A3E"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </>
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
