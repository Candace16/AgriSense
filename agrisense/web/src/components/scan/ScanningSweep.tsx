import { useTranslation } from 'react-i18next';
import { Sprout } from '../common/LeafMotion';

export function ScanningSweep({ imageSrc, demo }: { imageSrc: string; demo: boolean }) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-sm text-center" role="status">
      <div className="relative aspect-square overflow-hidden rounded-2xl border-2 border-forest">
        <img src={imageSrc} alt="" className="h-full w-full object-cover" />
        <div className="cd-analysis-sweep" aria-hidden="true" />
      </div>
      <p className="cd-scan-progress"><Sprout turning/>{t(demo ? 'scan.demoAnalyzing' : 'scan.analyzing')}</p>
    </div>
  );
}
