import { useTranslation } from 'react-i18next';
import { useDataMode } from '../api/mode';
import { ClaimsMatrixTable } from '../components/about/ClaimsMatrixTable';
import { IntegrityRulesCard } from '../components/about/IntegrityRulesCard';
import { CitationsList } from '../components/about/CitationsList';

export function AboutPage() {
  const { t } = useTranslation();
  const [mode] = useDataMode();

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8">
      <header className="border-b border-clay/30 pb-5">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold">{t('about.title')}</h1>
        <p className="mt-3">{t('about.subtitle')}</p>
      </header>
      <section className="rounded-xl border border-clay/30 p-5 space-y-2">
        <h2 className="font-serif text-xl font-bold">{t('landing.privacyTitle')}</h2>
        <p>{t('scan.subtitle')}</p>
        <p>{t('scan.demoSubtitle')}</p>
      </section>
      {mode === 'demo' && (
        <section className="space-y-4" aria-label={t('scan.demoExample')}>
          <h2 className="font-serif text-xl font-bold">{t('about.demoEvidence')}</h2>
          <ClaimsMatrixTable />
          <IntegrityRulesCard />
        </section>
      )}
      <CitationsList />
    </main>
  );
}

export default AboutPage;
