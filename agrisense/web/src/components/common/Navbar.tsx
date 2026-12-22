import { FieldControl } from './FieldSession';
import { languages } from '../../i18n/regional';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import { useAccount } from './AccountSession';
import { CameraShutterIcon, MoonNightIcon, NotebookIcon, ShieldSafeIcon, SunDayIcon, TerraceHillIcon, WeightPacketIcon } from './Icons';

const destinations = [
  ['/dashboard', 'nav.dashboard', TerraceHillIcon], ['/scan', 'nav.scan', CameraShutterIcon],
  ['/heatmap', 'nav.heatmap', TerraceHillIcon], ['/history', 'nav.history', NotebookIcon],
  ['/fl-console', 'nav.training', WeightPacketIcon], ['/model-health', 'nav.modelHealth', ShieldSafeIcon],
  ['/guide', 'records.guide', NotebookIcon],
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
  return <header className="cd-header"><div className="cd-header-inner">
    <Brand />
    <nav className="cd-topnav" aria-label={t('nav.menu')}>
      <NavLink to="/dashboard">{t('nav.dashboard')}</NavLink>
      <NavLink to="/scan">{t('nav.scan')}</NavLink><NavLink to="/guide">{t('records.guide')}</NavLink>
    </nav>
    <div className="cd-tools"><FieldControl/><select className="cd-language" aria-label="App language" value={i18n.language} onChange={e => { void i18n.changeLanguage(e.target.value); localStorage.setItem('agrisense_lang',e.target.value); }}>{Object.entries(languages).map(([code,names]) => <option key={code} value={code}>{names[0]}</option>)}</select>
      <button className="cd-icon-button" type="button" onClick={() => setDark(!dark)} aria-label={t(dark ? 'nav.dayField' : 'nav.nightField')}>{dark ? <SunDayIcon size={18} /> : <MoonNightIcon size={18} />}</button>
      <Link className="cd-account-link" to={user ? '/account' : '/login'}>{user ? t('account.shortNotebook') : t('account.login')}</Link>
      <div className="cd-menu" ref={menu}><button ref={trigger} className="cd-icon-button" aria-label={t('nav.menu')} aria-expanded={open} aria-controls="cd-menu-links" onClick={() => setOpen(!open)}><span className="cd-menu-lines" /></button>
      {open && <nav id="cd-menu-links" className="cd-popover" aria-label={t('nav.workspace')}><NavLink to="/game" onClick={() => setOpen(false)}><TerraceHillIcon size={17}/>{t('field.game')}</NavLink>{destinations.map(([url,key,Icon]) => <NavLink key={url} to={url} onClick={() => setOpen(false)}><Icon size={17} />{t(key)}</NavLink>)}</nav>}</div>
    </div></div></header>;
}
