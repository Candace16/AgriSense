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
import { DIRICHLET_DISTRIBUTIONS } from '../../mocks/flConsoleData';

export const DirichletSkewChart: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const chartData = DIRICHLET_DISTRIBUTIONS.map((d) => ({
    name: d.nodeName,
    [isHi ? 'आलू' : 'Potato']: d.potato,
    [isHi ? 'गेहूं' : 'Wheat']: d.wheat,
    [isHi ? 'सेब' : 'Apple']: d.apple,
    [isHi ? 'टमाटर' : 'Tomato']: d.tomato,
    [isHi ? 'मंडुआ' : 'Finger Millet']: d.millet,
  }));

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div>
        <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
          {t('flConsole.dirichletTitle', 'Non-IID Class Skew by Valley (Dirichlet α = 0.5)')}
        </h3>
        <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
          {t(
            'flConsole.dirichletSubtitle',
            'Each hill district naturally cultivates different crop varieties, creating real-world non-IID data distribution.'
          )}
        </p>
      </div>

      <div className="w-full h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis type="number" stroke="#8E7E70" fontSize={11} unit="%" domain={[0, 100]} />
            <YAxis type="category" dataKey="name" stroke="#8E7E70" fontSize={11} tickLine={false} width={80} />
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
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} iconType="circle" />

            <Bar dataKey={isHi ? 'आलू' : 'Potato'} stackId="a" fill="#C4582F" />
            <Bar dataKey={isHi ? 'गेहूं' : 'Wheat'} stackId="a" fill="#E0A100" />
            <Bar dataKey={isHi ? 'सेब' : 'Apple'} stackId="a" fill="#5C7A3E" />
            <Bar dataKey={isHi ? 'टमाटर' : 'Tomato'} stackId="a" fill="#8E7E70" />
            <Bar dataKey={isHi ? 'मंडुआ' : 'Finger Millet'} stackId="a" fill="#1F3A2B" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
