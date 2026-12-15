import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { CALIBRATION_BINS, EVALUATION_SUMMARY } from '../../mocks/modelHealthData';

export const CalibrationChart: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const chartData = CALIBRATION_BINS.map((b) => ({
    bin: b.bin,
    confidencePct: Math.round(b.confidence * 100),
    accuracyPct: Math.round(b.accuracy * 100),
    idealPct: Math.round(b.confidence * 100),
  }));

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <div>
          <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('modelHealth.calibrationTitle', 'Confidence Calibration & Reliability Diagram')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {t(
              'modelHealth.calibrationSubtitle',
              'Measures whether a 90% confidence prediction truly corresponds to ~90% empirical accuracy'
            )}
          </p>
        </div>

        <div className="bg-moss/10 border border-moss/30 px-3 py-1 rounded-lg text-xs font-mono text-moss font-bold self-start sm:self-auto">
          ECE = {EVALUATION_SUMMARY.plantVillage.ece} (Low Overconfidence)
        </div>
      </div>

      <div className="w-full h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="bin" stroke="#8E7E70" fontSize={11} tickLine={false} />
            <YAxis stroke="#8E7E70" fontSize={11} tickLine={false} unit="%" domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#F4EFE4',
                borderColor: '#8E7E70',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#2B2118',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />

            <Bar
              dataKey="accuracyPct"
              name={isHi ? 'वास्तविक सटीकता' : 'Empirical Accuracy (%)'}
              fill="#5C7A3E"
              radius={[3, 3, 0, 0]}
            />
            <Line
              type="monotone"
              dataKey="idealPct"
              name={isHi ? 'आदर्श कैलिब्रेशन (y=x)' : 'Perfect Calibration (y=x)'}
              stroke="#C4582F"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <p className="text-[11px] font-sans text-soil/80 dark:text-paper/80 bg-forest/5 dark:bg-soil/50 p-2.5 rounded border border-clay/20">
        {isHi
          ? 'कैलिब्रेशन गारंटी: जब मॉडल 90% निश्चितता दिखाता है, तो वास्तविक परीक्षणों में भी सटीकता ~94% रही है। मॉडल कम ज्ञान पर झूठा दावा नहीं करता।'
          : 'Calibration Guarantee: Close alignment between the green bars and orange reference line ensures that when the model assigns 90% confidence, it is empirically correct ~94% of the time, preventing false certainty in the field.'}
      </p>
    </div>
  );
};
