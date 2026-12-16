import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import { newEntryId, AccountError, accountRequest, saveEntry, type Entry, type Role, type User } from '../api/account';
import { useAccount } from '../components/common/AccountSession';
import { LeafLoading, Sprout } from '../components/common/LeafMotion';
import { LeafIcon, NotebookIcon, TerraceHillIcon, MagnifierIcon, RotateCcwIcon } from '../components/common/Icons';

const roles = [['farmer', LeafIcon], ['agronomist', TerraceHillIcon], ['researcher', MagnifierIcon]] as const;
function errorKey(error: unknown) {
  if (!(error instanceof AccountError) || error.status >= 500) return 'account.errors.offline';
  return 'account.errors.' + error.message;
}

export function AccessPage({ register = false, reset = false }: { register?: boolean; reset?: boolean }) {
  const { t, i18n } = useTranslation();
  const hi = i18n.language === 'hi';
  const label = (en: string, hindi: string) => hi ? hindi : en;
  const { user, status, change } = useAccount();
  const [role, setRole] = useState<Role>('farmer');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [complete, setComplete] = useState(false);
  const verify = register || reset;
  if (user) return <Navigate to="/dashboard" replace/>;
  if (complete) return <Navigate to="/login" replace/>;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const password = data.get('password');
    if (verify && password !== data.get('confirm')) { setError('mismatch'); return; }
    setError(''); setBusy(true);
    try {
      if (verify && !sent) {
        await accountRequest('send-code', {phone}); setSent(true); return;
      }
      if (reset) {
        await accountRequest('reset-password', { phone, password, code:data.get('code') }); setComplete(true); return;
      }
      const profile = await accountRequest<User>(register ? 'register' : 'login', register
        ? {phone,password,code:data.get('code'),role,name:data.get('name'),focus:data.get('focus')}
        : {email:phone,password});
      change(profile);
    } catch (e) { setError(e instanceof AccountError ? e.message : 'offline'); }
    finally { setBusy(false); }
  }
  return <main className="cinema-access"><section className="cinema-card">
    <header><span className="cd-brand"><img src="/images/story-emblem.webp" alt=""/>CropDet</span>
      <select aria-label={label('Language','भाषा')} value={hi ? 'hi' : 'en'} onChange={e => {
        const lang=e.target.value; void i18n.changeLanguage(lang); localStorage.setItem('agrisense_lang',lang); document.documentElement.lang=lang;
      }}><option value="en">English</option><option value="hi">हिन्दी</option></select></header>
    <p>{label('Grow Healthier. Detect Smarter.','स्वस्थ फ़सलें उगाएँ। रोग पहचानें।')}</p>
    <nav><Link aria-current={!verify ? 'page' : undefined} to="/login">{t('account.login')}</Link><Link aria-current={register ? 'page' : undefined} to="/register">{t('account.join')}</Link></nav>
    <h1>{sent ? label('Verify your number','अपना नंबर सत्यापित करें') : reset ? label('Reset password','पासवर्ड बदलें') : register ? t('account.join') : t('account.welcome')}</h1>
    <form onSubmit={submit} className="cd-access-form">
      <div hidden={sent} className="cinema-fields">
        {register && <label>{t('account.name')}<input name="name" autoComplete="name" required maxLength={80}/></label>}
        <label>{verify ? label('Phone number with country code','देश कोड सहित फ़ोन नंबर') : label('Phone number or existing email','फ़ोन नंबर या मौजूदा ईमेल')}
          <input type={verify ? 'tel' : 'text'} autoComplete={verify ? 'tel' : 'username'} value={phone} onChange={e=>setPhone(e.target.value)} required pattern={verify ? '[+][1-9][0-9]{7,14}' : undefined} placeholder={verify ? '+919876543210' : undefined}/></label>
        <label>{t('account.password')}<input type="password" name="password" required minLength={verify ? 12 : 1} maxLength={256} autoComplete={verify ? 'new-password':'current-password'}/>{verify && <small>{t('account.passwordHint')}</small>}</label>
        {verify && <label>{label('Confirm password','पासवर्ड की पुष्टि करें')}<input type="password" name="confirm" required autoComplete="new-password"/></label>}
        {register && <><label>{t('account.roleLabel')}<select value={role} onChange={e=>setRole(e.target.value as Role)}>{roles.map(([value])=><option key={value} value={value}>{t('account.roles.'+value)}</option>)}</select></label>
        <label>{t('account.focus.'+role)} <small>{t('account.optional')}</small><input key={role} name="focus" maxLength={120}/></label></>}
      </div>
      {sent && <div className="cinema-fields"><p>{label('Enter the SMS code sent to','इस नंबर पर भेजा गया कोड दर्ज करें')} {phone}</p><label>{label('Verification code','सत्यापन कोड')}<input name="code" autoFocus required inputMode="numeric" pattern="[0-9]{4,10}" autoComplete="one-time-code"/></label><button type="button" onClick={()=>{setSent(false);setError('');}}>{label('Change number or resend','नंबर बदलें या फिर भेजें')}</button></div>}
      {error && <p role="alert" className="cd-account-error">{t('account.errors.'+error,{defaultValue:t('account.errors.offline')})}</p>}
      <button className="cd-button primary" disabled={busy || status==='loading'}>{busy && <Sprout turning/>}{verify && !sent ? label('Send verification code','सत्यापन कोड भेजें') : sent ? label('Verify and continue','सत्यापित करें और आगे बढ़ें') : label('Continue','आगे बढ़ें')}</button>
    </form>{!verify && <Link to="/reset-password">{label('Forgot password? (phone accounts)','पासवर्ड भूल गए? (फ़ोन खाते)')}</Link>}
  </section></main>;
}
function Notebook({ user }: { user: User }) {
  const { t, i18n } = useTranslation();
  const { change } = useAccount();
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const key = useRef(newEntryId());
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const version = ++generation.current;
    setRefreshing(true); setError('');
    try {
      const entries = await accountRequest<Entry[]>('entries', undefined, user.id);
      if (version === generation.current) setRows(entries);
    } catch (e) { if (version === generation.current) setError(errorKey(e)); }
    finally { if (version === generation.current) setRefreshing(false); }
  }, [user.id]);
  useEffect(() => { void refresh(); return () => { generation.current++; }; }, [refresh]);
  async function addNote(e: FormEvent) {
    e.preventDefault(); if (!text.trim() || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await saveEntry(user, key.current, 'note', text.trim());
      key.current = newEntryId(); setText(''); setNotice('account.saved'); await refresh();
    } catch (e) { setError(errorKey(e)); } finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError('');
    try { await accountRequest('logout', {}); change(null); }
    catch (e) { setError(errorKey(e)); } finally { setBusy(false); }
  }
  return <main className="cd-notebook"><header className="cd-notebook-head">
    <div className="cd-notebook-avatar" aria-hidden="true">{user.name.slice(0,1).toLocaleUpperCase()}</div>
    <div><h1 className="cd-page-title">{t('account.notebook')}</h1><p>{user.name} · {t('account.roles.' + user.role)}</p></div>
    <button type="button" className="cd-button" onClick={logout} disabled={busy}>{t('account.logout')}</button>
  </header>
  <div className="cd-notebook-grid"><aside className="cd-profile-card">
    <img alt="" src="/images/crop-leaf.webp"/><h2>{t('account.profile')}</h2>
    <dl><dt>{user.email.startsWith('+') ? (i18n.language === 'hi' ? 'फ़ोन नंबर' : 'Phone number') : t('account.email')}</dt><dd>{user.email}</dd>
    {user.focus && <><dt>{t('account.focus.' + user.role)}</dt><dd>{user.focus}</dd></>}</dl>
    <Link to="/scan" className="cd-button primary"><LeafIcon size={18}/>{t('nav.scan')}</Link>
  </aside><section className="cd-journal">
    <form onSubmit={addNote}><label htmlFor="field-note">{t('account.noteLabel')}</label>
      <textarea id="field-note" maxLength={2000} required rows={3} placeholder={t('account.placeholders.' + user.role)} value={text} disabled={busy}
        onChange={e => { setText(e.target.value); key.current = newEntryId(); setNotice(''); }}/>
      <button className="cd-button primary" disabled={busy || !text.trim()}><NotebookIcon size={18}/>{t('account.saveNote')}</button>
    </form>
    {error && <p role="alert" className="cd-account-error">{t(error)}</p>}
    {notice && <p role="status">{t(notice)}</p>}
    <header><h2>{t('account.entries')}</h2><button type="button" className="cd-refresh" onClick={refresh} disabled={refreshing} aria-label={t('account.refresh')}><Sprout turning={refreshing}/>{t('account.refresh')}</button></header>
    {rows === null && refreshing && <LeafLoading/>}
    {rows?.length === 0 && <p className="cd-empty-journal">{t('account.empty')}</p>}
    <ul>{rows?.map(row => <li key={row.key}><div><strong>{t('account.kinds.' + row.kind)}</strong><time dateTime={row.created_at}>{new Intl.DateTimeFormat(i18n.language, { dateStyle:'medium', timeStyle:'short' }).format(new Date(row.created_at))}</time></div><p>{row.text}</p></li>)}</ul>
  </section></div></main>;
}

export function AccountPage() {
  const { t } = useTranslation();
  const { user, status, refresh } = useAccount();
  if (status === 'loading') return <LeafLoading/>;
  if (status === 'offline') return <main className="cd-gate"><h1>{t('account.errors.offline')}</h1><button className="cd-button" onClick={refresh}><RotateCcwIcon size={16}/>{t('account.refresh')}</button></main>;
  return user ? <Notebook key={user.id} user={user}/> : <Navigate to="/login" replace/>;
}
