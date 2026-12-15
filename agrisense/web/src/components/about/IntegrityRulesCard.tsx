import React from 'react';
import { useTranslation } from 'react-i18next';
import { DATA_INTEGRITY_RULES } from '../../mocks/pilotEvidenceData';
import { ShieldSafeIcon, NotebookIcon, CheckStampIcon } from '../common/Icons';

export const IntegrityRulesCard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const renderIcon = (idx: number) => {
    switch (idx) {
      case 0:
        return <ShieldSafeIcon size={20} className="text-terracotta" />;
      case 1:
        return <NotebookIcon size={20} className="text-forest dark:text-moss" />;
      default:
        return <CheckStampIcon size={20} className="text-moss" />;
    }
  };

  return (
    <div className="bg-paper dark:bg-soil/30 border-2 border-forest dark:border-moss rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
      <div>
        <h3 className="font-serif text-xl font-bold text-soil dark:text-paper">
          {t('about.integrityTitle', 'Our 3 Data Integrity Commitments')}
        </h3>
        <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
          {isHi
            ? 'बिना किसी शॉर्टकट के यथार्थवादी कृषि इंजीनियरिंग के सिद्धांत'
            : 'Uncompromising engineering standards ensuring genuine field reliability'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        {DATA_INTEGRITY_RULES.map((rule, idx) => (
          <div
            key={rule.id}
            className="p-4 rounded-xl border border-clay/25 bg-paper dark:bg-soil/40 space-y-2 hover:border-forest/40 transition-colors"
          >
            <div className="flex items-center gap-2 mb-1">
              {renderIcon(idx)}
              <h4 className="font-serif font-bold text-sm text-soil dark:text-paper">
                {isHi ? rule.titleHi : rule.titleEn}
              </h4>
            </div>
            <p className="text-xs font-sans text-soil/80 dark:text-paper/80 leading-relaxed">
              {isHi ? rule.descHi : rule.descEn}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
