import React from 'react';
import { useTranslation } from 'react-i18next';
import { ACADEMIC_CITATIONS } from '../../mocks/pilotEvidenceData';

export const CitationsList: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-clay/20 pb-3">
        <div>
          <h3 className="font-serif text-lg font-bold text-soil dark:text-paper">
            {t('about.citationsTitle', 'Agronomic & Machine Learning Citations')}
          </h3>
          <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
            Foundational research datasets and federated systems powering AgriSense
          </p>
        </div>

        <a
          href="https://github.com/Candace16/AgriSense"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-forest/10 hover:bg-forest/20 text-forest dark:text-moss text-xs font-mono font-semibold border border-forest/30 transition-colors"
        >
          <span>📦</span>
          <span>github.com/Candace16/AgriSense</span>
        </a>
      </div>

      <div className="divide-y divide-clay/15 text-xs font-sans">
        {ACADEMIC_CITATIONS.map((cit) => (
          <div key={cit.title} className="py-3 space-y-0.5">
            <p className="text-soil dark:text-paper font-serif">
              <strong>{cit.authors}</strong> ({cit.year}). <em>"{cit.title}"</em>
            </p>
            <div className="flex items-center gap-2 font-mono text-[11px] text-clay">
              <span>{cit.venue}</span>
              {cit.doiOrUrl && (
                <>
                  <span>•</span>
                  <a
                    href={cit.doiOrUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-forest dark:text-moss hover:underline"
                  >
                    {isHi ? 'प्रकाशन लिंक' : 'Source Link'} ↗
                  </a>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
