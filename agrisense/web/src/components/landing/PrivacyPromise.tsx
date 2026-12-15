import { useTranslation } from 'react-i18next';

export function PrivacyPromise() {
  const { t } = useTranslation();
  return (
    <section className="border-t border-clay/30 py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h2 className="mb-5 font-serif text-3xl font-bold">{t('landing.privacyTitle')}</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-clay/40 p-5">
            <h3 className="mb-2 font-serif text-lg font-bold">{t('scan.mode.real')}</h3>
            <p>{t('scan.subtitle')}</p>
          </div>
          <div className="rounded-lg border border-clay/40 p-5">
            <h3 className="mb-2 font-serif text-lg font-bold">{t('scan.mode.demo')}</h3>
            <p>{t('scan.demoSubtitle')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
