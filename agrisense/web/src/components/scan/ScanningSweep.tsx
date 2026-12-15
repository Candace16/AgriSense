import { useTranslation } from 'react-i18next';

export function ScanningSweep({ imageSrc, demo }: { imageSrc: string; demo: boolean }) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-sm text-center" role="status">
      <div className="relative aspect-square overflow-hidden rounded-2xl border-2 border-forest">
        <img src={imageSrc} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-forest/15 motion-safe:animate-pulse" />
      </div>
      <p className="mt-4 font-serif font-bold">{t(demo ? 'scan.demoAnalyzing' : 'scan.analyzing')}</p>
    </div>
  );
}
