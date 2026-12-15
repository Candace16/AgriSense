import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import {
  LeafIcon,
  SunDayIcon,
  MoonNightIcon,
} from './Icons';

interface NavbarProps {
  isSimpleMode: boolean;
  onToggleSimpleMode: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ isSimpleMode, onToggleSimpleMode }) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const [isDark, setIsDark] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    const isNight = document.documentElement.classList.contains('dark');
    setIsDark(isNight);
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
  };

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'hi' ? 'en' : 'hi';
    i18n.changeLanguage(nextLang);
    localStorage.setItem('agrisense_lang', nextLang);
  };

  const navLinks = [
    { to: '/scan', label: t('nav.scan') },
    { to: '/dashboard', label: t('nav.dashboard') },
    { to: '/heatmap', label: t('nav.heatmap') },
    { to: '/fl-console', label: t('nav.training') },
    { to: '/model-health', label: t('nav.modelHealth') },
    { to: '/history', label: t('nav.history') },
    { to: '/about', label: t('nav.about') },
  ];

  return (
    <header className="sticky top-0 z-50 bg-paper/95 dark:bg-paper/95 backdrop-blur-sm border-b border-clay/30 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group focus:outline-none">
            <div className="w-10 h-10 rounded bg-forest dark:bg-marigold text-paper dark:text-soil flex items-center justify-center shadow-stamp transition-transform group-hover:scale-105">
              <LeafIcon size={22} strokeWidth={2} />
            </div>
            <div>
              <span className="font-serif font-bold text-xl md:text-2xl text-forest dark:text-paper leading-none block">
                {t('nav.brand')}
              </span>
              <span className="font-mono text-[0.68rem] tracking-wider text-soil-muted uppercase block mt-0.5">
                {t('nav.subtitle')}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-sm font-sans font-medium transition-colors ${
                    isActive
                      ? 'text-forest dark:text-marigold font-bold border-b-2 border-forest dark:border-marigold pb-0.5'
                      : 'text-soil-muted hover:text-forest dark:hover:text-paper'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Quick Utility Toggles (Language, Theme, Simple Mode) */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Simple Mode Switch */}
            <button
              onClick={onToggleSimpleMode}
              title="Toggle Farmer-Simple Mode"
              className={`px-2.5 py-1.5 rounded text-xs font-mono font-semibold transition-all border ${
                isSimpleMode
                  ? 'bg-marigold text-soil border-marigold shadow-sm'
                  : 'bg-paper-warm border-clay/40 text-soil-muted hover:bg-paper-muted'
              }`}
            >
              {isSimpleMode ? '🌾 Simple Mode: ON' : '🌾 Simple'}
            </button>

            {/* Language Switcher (EN / HI) */}
            <button
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded text-xs font-sans font-bold border border-clay/40 bg-paper-warm hover:bg-paper-muted text-forest dark:text-paper transition-all"
              title="Switch Language"
            >
              {i18n.language === 'hi' ? 'English' : 'हिन्दी'}
            </button>

            {/* Night Field Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded border border-clay/40 bg-paper-warm hover:bg-paper-muted text-soil-muted hover:text-forest dark:hover:text-paper transition-all"
              title={isDark ? 'Switch to Day Paper' : 'Switch to Night Field'}
              aria-label="Toggle theme"
            >
              {isDark ? <SunDayIcon size={18} /> : <MoonNightIcon size={18} />}
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded border border-clay/40 bg-paper-warm text-soil-muted"
              aria-label="Toggle Navigation Menu"
            >
              <span className="block w-5 h-0.5 bg-current mb-1" />
              <span className="block w-5 h-0.5 bg-current mb-1" />
              <span className="block w-5 h-0.5 bg-current" />
            </button>

          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-clay/30 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded font-sans text-base font-medium text-forest dark:text-paper hover:bg-paper-muted"
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}

      </div>
    </header>
  );
};
