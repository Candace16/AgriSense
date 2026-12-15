import React, { useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { useTranslation } from 'react-i18next';
import { useDataMode } from './api/mode';
import './i18n';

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

// Pre-fetch ScanPage chunk so mobile capture screen is instantly available
import('./pages/ScanPage');

const RouteLoadingFallback: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-soil/60">
    <div className="w-8 h-8 border-2 border-forest/20 border-t-forest rounded-full animate-spin mb-3" />
    <span className="font-serif text-sm tracking-wide">Loading...</span>
  </div>
);

function DemoView({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [mode, setMode] = useDataMode();

  if (mode === 'demo') {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-marigold/20 px-4 py-2 text-sm">
          <span>{t('scan.demoExample')}</span>
          <button type="button" className="underline" onClick={() => setMode('real')}>{t('scan.mode.real')}</button>
        </div>
        {children}
      </>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 space-y-4">
      <h1 className="font-serif text-2xl font-bold">{t('scan.liveViewUnavailable')}</h1>
      <button type="button" onClick={() => setMode('demo')} className="rounded-lg bg-forest px-4 py-2 text-white">
        {t('scan.viewDemo')}
      </button>
    </main>
  );
}

export const App: React.FC = () => {
  const [isSimpleMode, setIsSimpleMode] = useState<boolean>(false);

  const toggleSimpleMode = () => {
    setIsSimpleMode((prev) => !prev);
  };

  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors">
        <Navbar isSimpleMode={isSimpleMode} onToggleSimpleMode={toggleSimpleMode} />
        
        <div className="flex-1">
          <Suspense fallback={<RouteLoadingFallback />}>
            {isSimpleMode ? (
              <SimpleModePage onLeaveSimpleMode={() => setIsSimpleMode(false)} />
            ) : (
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/scan" element={<ScanPage />} />
                <Route path="/dashboard" element={<DemoView><DashboardPage /></DemoView>} />
                <Route path="/heatmap" element={<DemoView><HeatmapPage /></DemoView>} />
                <Route path="/fl-console" element={<DemoView><FLConsolePage /></DemoView>} />
                <Route path="/model-health" element={<DemoView><ModelHealthPage /></DemoView>} />
                <Route path="/history" element={<DemoView><FieldHistoryPage /></DemoView>} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/simple" element={<SimpleModePage />} />
              </Routes>
            )}
          </Suspense>
        </div>

        <Footer isSimpleMode={isSimpleMode} onToggleSimpleMode={toggleSimpleMode} />
      </div>
    </Router>
  );
};

export default App;
