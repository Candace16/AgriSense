import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  CONFUSION_MATRIX_CLASSES,
  CONFUSION_MATRIX_DATA,
  EVALUATION_SUMMARY,
} from '../../mocks/modelHealthData';
import { ShieldSafeIcon } from '../common/Icons';

export const ConfusionMatrixGrid: React.FC = () => {
  const { t } = useTranslation();

  const classes = CONFUSION_MATRIX_CLASSES;

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
        <div>
          <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('modelHealth.confusionMatrixTitle', 'Multi-Class Confusion Matrix')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            {t(
              'modelHealth.confusionMatrixSubtitle',
              'Held-out real test set (1,420 specimens) grouped by near-duplicate dHash clusters'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-moss bg-moss/10 px-2.5 py-1 rounded-full border border-moss/20">
          <ShieldSafeIcon size={14} />
          <span>FPR = {EVALUATION_SUMMARY.plantVillage.falsePositiveRate}% (Low False Spraying)</span>
        </div>
      </div>

      {/* 6x6 Matrix Table */}
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full align-middle">
          <table className="w-full text-center border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-2 text-left font-serif text-[11px] text-clay font-normal">
                  Actual \ Predicted
                </th>
                {classes.map((c) => (
                  <th
                    key={c}
                    className="p-2 font-mono text-[10px] text-soil/80 dark:text-paper/80 uppercase font-semibold"
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CONFUSION_MATRIX_DATA.map((row, rowIndex) => (
                <tr key={classes[rowIndex]}>
                  <td className="p-2 text-left font-mono font-bold text-[11px] text-soil dark:text-paper whitespace-nowrap">
                    {classes[rowIndex]}
                  </td>
                  {row.map((val, colIndex) => {
                    const isDiagonal = rowIndex === colIndex;

                    // Shading calculation based on percentage
                    let bgStyle = 'bg-paper dark:bg-soil/40 text-soil/70 dark:text-paper/70';
                    if (isDiagonal) {
                      bgStyle = 'bg-forest/20 dark:bg-moss/30 font-bold text-forest dark:text-moss border border-forest/30 dark:border-moss/40';
                    } else if (val > 2.0) {
                      bgStyle = 'bg-terracotta/20 text-terracotta font-semibold';
                    } else if (val > 0.5) {
                      bgStyle = 'bg-clay/10 text-clay';
                    }

                    return (
                      <td key={colIndex} className="p-1">
                        <div
                          className={`w-full py-2 px-1.5 rounded text-[11px] font-mono transition-colors ${bgStyle}`}
                        >
                          {val.toFixed(1)}%
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-[11px] font-mono text-clay border-t border-clay/15 pt-2 flex flex-wrap justify-between gap-2">
        <span>Diagonal values represent true positive accuracy per pathology class.</span>
        <span className="text-moss font-semibold">Overall False-Positive Rate: 2.1%</span>
      </div>
    </div>
  );
};
