import { FieldSession } from './components/common/FieldSession';
import './styles/field.css';
import { languages } from './i18n/regional';
import { useCallback, useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar, DashboardSidebar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { AccountSession, useAccount } from './components/common/AccountSession';
import { LeafLoading, RouteBloom } from './components/common/LeafMotion';
import { useTranslation } from 'react-i18next';
import { GuidePage } from './pages/GuidePage';
import './i18n';
import { CropDetIntro } from './components/common/CropDetIntro';

// Route code-splitting with React.lazy
const RegionalAtlas = lazy(() => import('./pages/RegionalAtlas'));
const FarmGame = lazy(() => import('./pages/FarmGame'));
const ScanPage = lazy(() => import('./pages/ScanPage'));
const RecordsPage = lazy(() => import('./pages/RecordsPage'));
const AccessPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccessPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccountPage })));

// Pre-fetch ScanPage chunk so mobile capture screen is instantly available
import('./pages/ScanPage');

function AppLayout() {
  const { pathname } = useLocation();
  const { user, status, refresh } = useAccount();
  const [intro, setIntro] = useState(true);
  const finishIntro = useCallback(() => setIntro(false), []);
  const { t, i18n } = useTranslation();
  const [choice, setChoice] = useState(i18n.language);
  const [chosenFor, setChosenFor] = useState('');
  useEffect(() => { if (!user) setChosenFor(''); }, [user]);
  const access = pathname === '/login' || pathname === '/register' || pathname === '/reset-password';
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (intro) return <CropDetIntro onFinish={finishIntro}/>;
  if (status === 'loading') return <LeafLoading/>;
  if (status === 'offline' && (user || !access)) return <main className="cinema-access">
    <section className="cinema-card" role="alert"><p>{t('account.errors.offline')}</p>
      <button type="button" className="cd-button primary" onClick={refresh}>{t('account.refresh')}</button>
    </section>
  </main>;
  if (!user && !access) return <Navigate to="/login" replace/>;
  if (user && (chosenFor !== user.id)) {
    const labels = languages[choice] || languages.en;
    return <main className="cinema-access"><section className="cinema-card"><header><span className="cd-brand"><img src="/images/story-emblem.webp" alt=""/>CropDet</span></header>
      <h1 lang={choice}>{labels[1]}</h1><label className="cinema-fields"><select aria-label="App language" value={choice} onChange={e => setChoice(e.target.value)}>
      {Object.entries(languages).map(([id, names]) => <option key={id} value={id} lang={id}>{names[0]}</option>)}</select></label>
      <button className="cd-button primary" onClick={async () => { await i18n.changeLanguage(choice); localStorage.setItem('agrisense_lang',choice); document.documentElement.lang=choice; setChosenFor(user.id); }}>{labels[2]}</button>
    </section></main>;
  }
  if (user && (access || pathname === '/')) return <Navigate to="/dashboard" replace/>;
  if (access) return <Suspense fallback={<LeafLoading/>}><AccessPage key={pathname} register={pathname === '/register'} reset={pathname === '/reset-password'}/></Suspense>;
  return (
      <FieldSession key={user?.id}><div className="flex flex-col min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors">
        <Navbar />
        
        <div className={pathname === '/dashboard' ? 'cd-dashboard-layout' : 'flex-1'}>
          {pathname === '/dashboard' && <DashboardSidebar />}
          <div className="cd-route" key={pathname + (user?.id ?? '')}>
          <RouteBloom />
          <Suspense fallback={<LeafLoading />}>
              <Routes>
                <Route path="/scan" element={<ScanPage />} />
                <Route path="/heatmap" element={<RegionalAtlas/>} />
                {['dashboard','history','model-health','fl-console'].map(view =>
                  <Route key={view} path={'/' + view} element={<RecordsPage view={view}/>} />)}
                <Route path="/game" element={<FarmGame/>} />
                <Route path="/guide" element={<GuidePage />} />
                {['simple','about','home'].map(path => <Route key={path} path={'/' + path} element={<Navigate replace to={path === 'home' ? '/dashboard' : '/guide'}/>} />)}
                <Route path="/register" element={<AccessPage register />} />
                <Route path="/login" element={<AccessPage />} />
                <Route path="/account" element={<AccountPage />} />
              </Routes>
          </Suspense>
          </div>
        </div>

        <Footer />
      </div></FieldSession>

  );
};

export const App = () => <Router><AccountSession><AppLayout /></AccountSession></Router>;
export default App;
