import React from 'react';
import { useTranslation } from 'react-i18next';
import { PER_CLASS_METRICS, type PerClassEvaluation } from '../../mocks/modelHealthData';
import { WheatIcon, PotatoIcon, AppleIcon } from '../common/Icons';

export const PerClassMetricsTable: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const getCropIcon = (crop: string) => {
    switch (crop.toLowerCase()) {
      case 'wheat':
        return <WheatIcon size={14} className="text-marigold" />;
      case 'potato':
        return <PotatoIcon size={14} className="text-soil dark:text-clay" />;
      case 'apple':
        return <AppleIcon size={14} className="text-moss" />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div>
        <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
          {t('modelHealth.perClassMetrics', 'Per-Class Precision, Recall & Macro-F1')}
        </h3>
        <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
          {isHi
            ? 'प्रत्येक फसल रोग की स्वतंत्र पहचान क्षमता और परीक्षण नमूनों की संख्या'
            : 'Independent pathology precision, recall rates, and held-out test support volume'}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-clay/20 text-soil/60 dark:text-paper/60 font-mono uppercase text-[10px]">
              <th className="py-2.5 px-3">Pathology / Class</th>
              <th className="py-2.5 px-3">Crop</th>
              <th className="py-2.5 px-3 text-right">Precision</th>
              <th className="py-2.5 px-3 text-right">Recall</th>
              <th className="py-2.5 px-3 text-right">F1-Score</th>
              <th className="py-2.5 px-3 text-right">Support</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-clay/15 font-sans">
            {PER_CLASS_METRICS.map((row: PerClassEvaluation) => (
              <tr
                key={row.classNameEn}
                className="hover:bg-forest/5 dark:hover:bg-soil/40 transition-colors"
              >
                <td className="py-3 px-3 font-serif font-bold text-soil dark:text-paper">
                  {isHi ? row.classNameHi : row.classNameEn}
                </td>

                <td className="py-3 px-3">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-soil/80 dark:text-paper/80">
                    {getCropIcon(row.cropEn)}
                    <span>{row.cropEn}</span>
                  </div>
                </td>

                <td className="py-3 px-3 font-mono text-right text-soil dark:text-paper font-semibold">
                  {(row.precision * 100).toFixed(1)}%
                </td>

                <td className="py-3 px-3 font-mono text-right text-soil dark:text-paper font-semibold">
                  {(row.recall * 100).toFixed(1)}%
                </td>

                <td className="py-3 px-3 font-mono text-right text-forest dark:text-moss font-bold">
                  {row.f1.toFixed(3)}
                </td>

                <td className="py-3 px-3 font-mono text-right text-clay">
                  {row.support}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
