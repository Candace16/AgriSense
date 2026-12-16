import { RegionalMap } from '../components/heatmap/RegionalMap';
import { UTTARAKHAND_HOTSPOTS } from '../mocks/heatmapData';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StatCard } from '../components/dashboard/StatCard';
import { OutbreakAlertCard } from '../components/dashboard/OutbreakAlertCard';
import { WeeklyTrendChart } from '../components/dashboard/WeeklyTrendChart';
import { RecentScansFeed } from '../components/dashboard/RecentScansFeed';
import { NodeClusterStatus } from '../components/dashboard/NodeClusterStatus';
import { ACTIVE_OUTBREAK_ALERT, PILOT_NODES, WEEKLY_TREND_DATA } from '../mocks/dashboardData';
import { useApi } from '../api';
import {
  TerraceHillIcon,
  ShieldSafeIcon,
  MagnifierIcon,
  WarningAlertIcon,

} from '../components/common/Icons';

export const DashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const api = useApi();
  const [activeAlert, setActiveAlert] = useState(ACTIVE_OUTBREAK_ALERT);

  useEffect(() => {
    api.getAlerts().then((alerts) => {
      if (alerts && alerts.length > 0) {
        const a = alerts[0];
        setActiveAlert({
          id: a.id,
          diseaseEn: a.diseaseNameEn,
          diseaseHi: a.diseaseNameHi,
          pathogen: 'Phytophthora infestans / Puccinia',
          cropEn: a.cropNameEn,
          cropHi: a.cropNameHi,
          zone: a.zone,
          district: a.district,
          severity: a.severity === 'low' ? 'moderate' : a.severity,
          detections: a.detections,
          radiusKm: a.radiusKm,
          date: a.createdAt,
          advisoryEn: a.readAloudTextEn,
          advisoryHi: a.readAloudTextHi,
        });
      }
    }).catch(() => {});
  }, [api]);

  const [hotspot,setHotspot] = useState(UTTARAKHAND_HOTSPOTS[0]);
  const healthyScans = WEEKLY_TREND_DATA.reduce((sum, day) => sum + day.healthy, 0);
  const weeklyScans = WEEKLY_TREND_DATA.reduce((sum, d) => sum + d.healthy + d.rust + d.lateBlight + d.appleScab + d.earlyBlight, 0);

  return (
    <main className="min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-5">
        <header><h1 className="cd-page-title">{t('dashboard.title')}</h1><p className="cd-scan-tip">{t('dashboard.subtitle')}</p></header>
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-3" aria-label={t('dashboard.title')}>
          <StatCard label={isHi ? 'साप्ताहिक स्कैन' : 'Weekly scans'} value={weeklyScans} icon={<MagnifierIcon size={18}/>} />
          <StatCard label={isHi ? 'स्वस्थ फ़सल' : 'Healthy scans'} value={healthyScans} icon={<ShieldSafeIcon size={18}/>} />
          <StatCard label={isHi ? 'ध्यान दें' : 'Attention needed'} value={weeklyScans - healthyScans} icon={<WarningAlertIcon size={18}/>} />
          <StatCard label={isHi ? 'भागीदार नोड' : 'Participating nodes'} value={PILOT_NODES.length} icon={<TerraceHillIcon size={18}/>} />
        </section>
        <div className="cd-analytics-grid">
          <OutbreakAlertCard alert={activeAlert} /><WeeklyTrendChart />
          <RecentScansFeed /><NodeClusterStatus />
        </div>
        <section className="cd-board-panel"><h2>{t('nav.heatmap')}</h2><RegionalMap hotspots={UTTARAKHAND_HOTSPOTS} selectedHotspotId={hotspot.id} onSelectHotspot={setHotspot} currentDay={20}/></section>
        <nav className="cd-actions"><Link to="/heatmap" className="cd-button">{t('nav.heatmap')}</Link><Link to="/fl-console" className="cd-button">{t('nav.training')}</Link></nav>
      </div>
    </main>
  );
};

export default DashboardPage;
