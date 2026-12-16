import React, { useCallback, useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Navbar, DashboardSidebar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { AccountSession, useAccount } from './components/common/AccountSession';
import { LeafLoading, RouteBloom } from './components/common/LeafMotion';
import { useTranslation } from 'react-i18next';
import { useDataMode } from './api/mode';
import './i18n';
import { CropDetIntro } from './components/common/CropDetIntro';

// Route code-splitting with React.lazy
const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const ScanPage = lazy(() => import('./pages/ScanPage').then((m) => ({ default: m.ScanPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const HeatmapPage = lazy(() => import('./pages/HeatmapPage').then((m) => ({ default: m.HeatmapPage })));
const FLConsolePage = lazy(() => import('./pages/FLConsolePage').then((m) => ({ default: m.FLConsolePage })));
const ModelHealthPage = lazy(() => import('./pages/ModelHealthPage').then((m) => ({ default: m.ModelHealthPage })));
const FieldHistoryPage = lazy(() => import('./pages/FieldHistoryPage').then((m) => ({ default: m.FieldHistoryPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const SimpleModePage = lazy(() => import('./pages/SimpleModePage').then((m) => ({ default: m.SimpleModePage })));
const AccessPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccessPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccountPage })));

// Pre-fetch ScanPage chunk so mobile capture screen is instantly available
import('./pages/ScanPage');

function DemoView({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [mode, setMode] = useDataMode();

  if (mode === 'demo') {
    return (
      <>
        <div className="cd-demo-strip">
          <span>{t('scan.demoExample')}</span>
          <button type="button" className="underline" onClick={() => setMode('real')}>{t('scan.mode.real')}</button>
        </div>
        {children}
      </>
    );
  }

  return (
    <main className="cd-gate">
      <img src="/favicon.svg" alt="" width="40" height="40" />
        <h1>{t('scan.liveViewUnavailable')}</h1><p>{t('home.demoGate')}</p>
      <button type="button" onClick={() => setMode('demo')} className="cd-button primary">
        {t('scan.viewDemo')}
      </button>
    </main>
  );
}

function DashboardEntry() {
  const [mode, setMode] = useDataMode();
  const { t } = useTranslation();
  if (mode === 'demo') return <DemoView><DashboardPage/></DemoView>;
  return <main className="cd-notebook"><h1 className="cd-page-title">{t('nav.dashboard')}</h1>
    <div className="cd-actions my-6"><Link className="cd-button primary" to="/scan">{t('nav.scan')}</Link><Link className="cd-button" to="/account">{t('account.notebook')}</Link></div>
    <section className="cd-board-panel"><h2>{t('nav.heatmap')}</h2><p>{t('scan.liveViewUnavailable')}</p><button className="cd-button mt-3" onClick={() => setMode('demo')}>{t('scan.viewDemo')}</button></section></main>;
}

function AppLayout() {
  const { pathname } = useLocation();
  const { user, status } = useAccount();
  const [intro, setIntro] = useState(true);
  const finishIntro = useCallback(() => setIntro(false), []);
  const access = pathname === '/login' || pathname === '/register' || pathname === '/reset-password';
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (intro) return <CropDetIntro onFinish={finishIntro}/>;
  if (status === 'loading') return <LeafLoading/>;
  if (!user && !access) return <Navigate to="/login" replace/>;
  if (user && (access || pathname === '/')) return <Navigate to="/dashboard" replace/>;
  if (access) return <Suspense fallback={<LeafLoading/>}><AccessPage key={pathname} register={pathname === '/register'} reset={pathname === '/reset-password'}/></Suspense>;
  return (
      <div className="flex flex-col min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors">
        <Navbar />
        
        <div className={pathname === '/dashboard' ? 'cd-dashboard-layout' : 'flex-1'}>
          {pathname === '/dashboard' && <DashboardSidebar />}
          <div className="cd-route" key={pathname + (user?.id ?? '')}>
          <RouteBloom />
          <Suspense fallback={<LeafLoading />}>
              <Routes>
                <Route path="/home" element={<LandingPage />} />
                <Route path="/scan" element={<ScanPage />} />
                <Route path="/dashboard" element={<DashboardEntry />} />
                <Route path="/heatmap" element={<DemoView><HeatmapPage /></DemoView>} />
                <Route path="/fl-console" element={<DemoView><FLConsolePage /></DemoView>} />
                <Route path="/model-health" element={<DemoView><ModelHealthPage /></DemoView>} />
                <Route path="/history" element={<DemoView><FieldHistoryPage /></DemoView>} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/simple" element={<SimpleModePage />} />
                <Route path="/register" element={<AccessPage register />} />
                <Route path="/login" element={<AccessPage />} />
                <Route path="/account" element={<AccountPage />} />
              </Routes>
          </Suspense>
          </div>
        </div>

        <Footer />
      </div>

  );
};

export const App = () => <Router><AccountSession><AppLayout /></AccountSession></Router>;
export default App;
