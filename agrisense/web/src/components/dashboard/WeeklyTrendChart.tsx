import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { WEEKLY_TREND_DATA } from '../../mocks/dashboardData';

export const WeeklyTrendChart: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const chartData = WEEKLY_TREND_DATA.map((d) => ({
    name: isHi ? d.dayHi : d.day,
    [isHi ? 'पीला रतुआ' : 'Stripe Rust']: d.rust,
    [isHi ? 'पछेती झुलसा' : 'Late Blight']: d.lateBlight,
    [isHi ? 'सेब स्कैब' : 'Apple Scab']: d.appleScab,
    [isHi ? 'अगेती झुलसा' : 'Early Blight']: d.earlyBlight,
    [isHi ? 'स्वस्थ' : 'Healthy']: d.healthy,
  }));

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-6">
        <div>
          <h2 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('dashboard.weeklyTrendTitle', '7-Day Disease Incidence Trend')}
          </h2>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {t(
              'dashboard.weeklyTrendSubtitle',
              'Pathology proportions across terraced valleys (Kumaon & Garhwal)'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-clay">
          <span className="w-2 h-2 rounded-full bg-forest dark:bg-moss" />
          <span>Aggregated Node Telemetry</span>
        </div>
      </div>

      <div className="w-full h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="name" stroke="#8E7E70" fontSize={11} tickLine={false} />
            <YAxis stroke="#8E7E70" fontSize={11} tickLine={false} />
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
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
              iconType="circle"
            />
            <Bar
              dataKey={isHi ? 'पछेती झुलसा' : 'Late Blight'}
              stackId="a"
              fill="#C4582F"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey={isHi ? 'पीला रतुआ' : 'Stripe Rust'}
              stackId="a"
              fill="#E0A100"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey={isHi ? 'सेब स्कैब' : 'Apple Scab'}
              stackId="a"
              fill="#8E7E70"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey={isHi ? 'अगेती झुलसा' : 'Early Blight'}
              stackId="a"
              fill="#5C7A3E"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey={isHi ? 'स्वस्थ' : 'Healthy'}
              stackId="a"
              fill="#1F3A2B"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
