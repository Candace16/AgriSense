import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LeafIcon, LockPrivacyIcon } from './Icons';
import { Stamp } from './Stamp';

interface FooterProps {
  isSimpleMode: boolean;
  onToggleSimpleMode: () => void;
}

export const Footer: React.FC<FooterProps> = ({ isSimpleMode, onToggleSimpleMode }) => {
  const { t, i18n } = useTranslation();

  return (
    <footer className="bg-paper-warm dark:bg-paper-warm border-t-2 border-clay/40 py-16 text-soil-muted text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          
          {/* Brand Info (5 cols) */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-forest dark:bg-marigold text-paper dark:text-soil flex items-center justify-center shadow-stamp">
                <LeafIcon size={18} />
              </div>
              <span className="font-serif font-bold text-xl text-forest dark:text-paper">
                AgriSense
              </span>
            </div>

            <p className="text-xs text-soil-muted max-w-sm font-sans leading-relaxed">
              {t('landing.heroNarrative')}
            </p>

            <div className="pt-2">
              <Stamp variant="secure" size="sm" rotate="none">
                {t('scan.mode.real')}
              </Stamp>
            </div>
          </div>

          {/* Navigation Links (4 cols) */}
          <div className="md:col-span-4 grid grid-cols-2 gap-4 text-xs font-sans">
            <div className="space-y-2">
              <span className="font-mono uppercase font-bold text-forest dark:text-paper tracking-wider block mb-2">
                Features
              </span>
              <Link to="/scan" className="block hover:underline">{t('nav.scan')}</Link>
              <Link to="/dashboard" className="block hover:underline">{t('nav.dashboard')}</Link>
              <Link to="/heatmap" className="block hover:underline">{t('nav.heatmap')}</Link>
              <Link to="/history" className="block hover:underline">{t('nav.history')}</Link>
            </div>

            <div className="space-y-2">
              <span className="font-mono uppercase font-bold text-forest dark:text-paper tracking-wider block mb-2">
                Systems & ML
              </span>
              <Link to="/fl-console" className="block hover:underline">{t('nav.training')}</Link>
              <Link to="/model-health" className="block hover:underline">{t('nav.modelHealth')}</Link>
              <Link to="/about" className="block hover:underline">{t('nav.about')}</Link>
              <a
                href="https://github.com/Candace16/AgriSense"
                target="_blank"
                rel="noreferrer"
                className="block hover:underline font-bold text-forest dark:text-marigold"
              >
                GitHub Source ↗
              </a>
            </div>
          </div>

          {/* Quick Language & Simple Mode Controls (3 cols) */}
          <div className="md:col-span-3 space-y-3 bg-paper dark:bg-paper p-4 rounded border border-clay/30 text-xs">
            <span className="font-mono uppercase font-bold text-soil block">
              Preferences
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => i18n.changeLanguage('en')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                  i18n.language === 'en'
                    ? 'border-forest bg-forest text-paper dark:border-marigold dark:bg-marigold dark:text-soil'
                    : 'border-clay/40 hover:bg-paper-muted'
                }`}
              >
                English
              </button>
              <button
                onClick={() => i18n.changeLanguage('hi')}
                className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border ${
                  i18n.language === 'hi'
                    ? 'border-forest bg-forest text-paper dark:border-marigold dark:bg-marigold dark:text-soil'
                    : 'border-clay/40 hover:bg-paper-muted'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <div className="pt-2 border-t border-clay/20">
              <button
                onClick={onToggleSimpleMode}
                className="w-full text-left font-mono text-[0.72rem] text-forest dark:text-marigold hover:underline"
              >
                {isSimpleMode ? 'Disable Simple Mode (Standard UI)' : 'Enable Simple Mode (Big Icons)'}
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Credits & Integrity */}
        <div className="mt-12 pt-6 border-t border-clay/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono">
          <div>
            © 2026 AgriSense Project. Licensed under Apache 2.0.
          </div>
          <div className="flex items-center gap-2 text-moss">
            <LockPrivacyIcon size={14} />
            <span>{t('scan.subtitle')}</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
