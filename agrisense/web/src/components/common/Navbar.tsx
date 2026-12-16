import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAccount } from './AccountSession';
import { CameraShutterIcon, LeafIcon, MoonNightIcon, NotebookIcon, ShieldSafeIcon, SunDayIcon, TerraceHillIcon, WeightPacketIcon } from './Icons';

const destinations = [
  ['/dashboard', 'nav.dashboard', TerraceHillIcon], ['/scan', 'nav.scan', CameraShutterIcon],
  ['/heatmap', 'nav.heatmap', TerraceHillIcon], ['/history', 'nav.history', NotebookIcon],
  ['/fl-console', 'nav.training', WeightPacketIcon], ['/model-health', 'nav.modelHealth', ShieldSafeIcon],
  ['/simple', 'nav.simpleMode', LeafIcon], ['/about', 'nav.about', NotebookIcon],
] as const;

export function Brand() {
  return <Link className="cd-brand" to="/" aria-label="CropDet"><img src="/favicon.svg" width="35" height="36" alt="" />CropDet</Link>;
}

export function DashboardSidebar() {
  const { t } = useTranslation();
  return <aside className="cd-sidebar"><nav aria-label={t('nav.workspace')}>
    {destinations.map(([url, key, Icon]) => <NavLink key={url} to={url}><Icon size={19} />{t(key)}</NavLink>)}
  </nav><Link to="/scan" className="cd-side-photo"><img src="/images/crop-leaf.webp" alt="" /><span>{t('nav.scan')} →</span></Link></aside>;
}

export function Navbar() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAccount();
  const [dark, setDark] = useState(() => localStorage.getItem('cropdet-theme') === 'dark');
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('cropdet-theme', dark ? 'dark' : 'light');
  }, [dark]);
  useEffect(() => { document.documentElement.lang = i18n.language; }, [i18n.language]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, [open]);
  function language() {
    const next = i18n.language === 'hi' ? 'en' : 'hi';
    void i18n.changeLanguage(next);
    localStorage.setItem('agrisense_lang', next);
  }
  return <header className="cd-header"><div className="cd-header-inner">
    <Brand />
    <nav className="cd-topnav" aria-label={t('nav.menu')}>
      <NavLink to="/home" end>{t('nav.home')}</NavLink>
      {pathname === '/' ? <a href="#features">{t('nav.features')}</a> : <NavLink to="/dashboard">{t('nav.dashboard')}</NavLink>}
      <NavLink to="/about">{t('nav.about')}</NavLink><NavLink to="/simple">{t('nav.help')}</NavLink>
    </nav>
    <div className="cd-tools"><button type="button" className="cd-language" aria-label={i18n.language === 'hi' ? 'Switch to English' : 'हिन्दी में बदलें'} onClick={language}>
      <span className={i18n.language === 'en' ? 'selected' : ''}>EN</span><i /> <span lang="hi" className={i18n.language === 'hi' ? 'selected' : ''}>हिंदी</span></button>
      <button className="cd-icon-button" type="button" onClick={() => setDark(!dark)} aria-label={t(dark ? 'nav.dayField' : 'nav.nightField')}>{dark ? <SunDayIcon size={18} /> : <MoonNightIcon size={18} />}</button>
      <Link className="cd-account-link" to={user ? '/account' : '/login'}>{user ? t('account.shortNotebook') : t('account.login')}</Link>
      <div className="cd-menu" ref={menu}><button ref={trigger} className="cd-icon-button" aria-label={t('nav.menu')} aria-expanded={open} aria-controls="cd-menu-links" onClick={() => setOpen(!open)}><span className="cd-menu-lines" /></button>
      {open && <nav id="cd-menu-links" className="cd-popover" aria-label={t('nav.workspace')}><NavLink to="/home" end onClick={() => setOpen(false)}>{t('nav.home')}</NavLink>{destinations.map(([url,key,Icon]) => <NavLink key={url} to={url} onClick={() => setOpen(false)}><Icon size={17} />{t(key)}</NavLink>)}</nav>}</div>
    </div></div></header>;
}
