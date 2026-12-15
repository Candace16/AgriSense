import React from 'react';
import { useTranslation } from 'react-i18next';
import { CLAIMS_EVIDENCE_TABLE, type ClaimItem } from '../../mocks/pilotEvidenceData';
import { Stamp, type StampVariant } from '../common/Stamp';

export const ClaimsMatrixTable: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const getStampVariant = (status: ClaimItem['status']): StampVariant => {
    switch (status) {
      case 'measured':
        return 'measured';
      case 'verified_invariant':
        return 'confirmed';
      case 'benchmark':
        return 'measured';
      default:
        return 'measured';
    }
  };

  return (
    <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
      <div>
        <h3 className="font-serif text-xl font-bold text-soil dark:text-paper">
          {t('about.claimsMatrixTitle', 'Claims & Evidence Traceability Matrix')}
        </h3>
        <p className="text-xs text-soil/70 dark:text-paper/70 font-sans">
          {t(
            'about.claimsMatrixSubtitle',
            'Every figure, accuracy threshold, and latency benchmark traced directly to verifiable codebase artifacts'
          )}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-clay/20 text-soil/60 dark:text-paper/60 font-mono uppercase text-[10px]">
              <th className="py-2.5 px-3 w-1/4">{t('about.claimHeader', 'Claim / Specification')}</th>
              <th className="py-2.5 px-3 w-2/5">{t('about.evidenceHeader', 'Implementation in Codebase')}</th>
              <th className="py-2.5 px-3 text-center">{t('about.statusHeader', 'Status')}</th>
              <th className="py-2.5 px-3 font-mono">{t('about.verifyHeader', 'Verification Procedure')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-clay/15 font-sans">
            {CLAIMS_EVIDENCE_TABLE.map((item: ClaimItem) => (
              <tr
                key={item.id}
                className="hover:bg-forest/5 dark:hover:bg-soil/40 transition-colors"
              >
                <td className="py-3.5 px-3 font-serif font-bold text-soil dark:text-paper align-top">
                  {isHi ? item.claimHi : item.claimEn}
                </td>

                <td className="py-3.5 px-3 text-soil/85 dark:text-paper/85 text-[11px] leading-relaxed align-top">
                  {isHi ? item.evidenceHi : item.evidenceEn}
                </td>

                <td className="py-3.5 px-3 text-center align-top whitespace-nowrap">
                  <Stamp variant={getStampVariant(item.status)} size="sm">
                    {isHi ? item.statusLabelHi : item.statusLabelEn}
                  </Stamp>
                </td>

                <td className="py-3.5 px-3 font-mono text-[10px] text-clay align-top bg-forest/5 dark:bg-soil/50 rounded">
                  <code>{isHi ? item.procedureHi : item.procedureEn}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
