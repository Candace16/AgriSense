import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { StatCard } from '../components/dashboard/StatCard';
import { OutbreakAlertCard } from '../components/dashboard/OutbreakAlertCard';
import { WeeklyTrendChart } from '../components/dashboard/WeeklyTrendChart';
import { RecentScansFeed } from '../components/dashboard/RecentScansFeed';
import { NodeClusterStatus } from '../components/dashboard/NodeClusterStatus';
import { ACTIVE_OUTBREAK_ALERT } from '../mocks/dashboardData';
import { useApi } from '../api';
import {
  TerraceHillIcon,
  ShieldSafeIcon,
  MagnifierIcon,
  WarningAlertIcon,
  ChevronRightIcon,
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

  return (
    <main className="min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-clay/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest/10 dark:bg-moss/20 text-forest dark:text-moss text-xs font-mono mb-2">
              <TerraceHillIcon size={14} />
              <span>{t('dashboard.clusterPilots', 'Uttarakhand Pilot Belt • 5 Active Nodes')}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-soil dark:text-paper">
              {t('dashboard.title', 'Regional Agronomy & Cluster Dashboard')}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-soil/75 dark:text-paper/75 max-w-2xl mt-1">
              {t(
                'dashboard.subtitle',
                'Real-time surveillance across 5 hill federated nodes in Uttarakhand. Privacy-preserving disease telemetry.'
              )}
            </p>
          </div>

          {/* Quick Action Link to Scan */}
          <Link
            to="/scan"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-forest text-paper hover:bg-forest/90 font-serif text-xs font-semibold self-start md:self-auto cursor-pointer shadow-sm transition-transform hover:scale-[1.02]"
          >
            <MagnifierIcon size={16} />
            <span>{t('dashboard.viewScan', 'Diagnose New Leaf')}</span>
          </Link>
        </div>

        {/* 4 Stat Cards Row */}
        <section aria-label="Key telemetry statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label={t('dashboard.activeNodes', 'Active Farm Nodes')}
            value="5"
            stampText={isHi ? 'प्रमाणित' : 'MEASURED'}
            stampVariant="measured"
            footnote="Mukteshwar, Chamoli, Almora, Bhowali, Joshimath"
            icon={<TerraceHillIcon size={20} />}
          />

          <StatCard
            label={t('dashboard.totalScans', 'Total On-Device Scans')}
            value="1,420"
            stampText={isHi ? 'पुष्ट' : 'CONFIRMED'}
            stampVariant="confirmed"
            footnote={t('scan.demoExample')}
            icon={<MagnifierIcon size={20} />}
          />

          <StatCard
            label={t('dashboard.zeroTransit', 'Raw Images Uploaded')}
            value="—"
            stampText={isHi ? 'सुरक्षित' : 'SECURE'}
            stampVariant="secure"
            footnote={t('scan.subtitle')}
            icon={<ShieldSafeIcon size={20} />}
          />

          <StatCard
            label={t('dashboard.activeAlerts', 'Active Outbreak Warnings')}
            value="1 Cluster"
            stampText={isHi ? 'सक्रिय' : 'HIGH RISK'}
            stampVariant="uncertain"
            footnote="Late Blight spike in Nainital district"
            icon={<WarningAlertIcon size={20} />}
          />
        </section>

        {/* Active Outbreak Alert Banner */}
        <section aria-label="Regional outbreak alert">
          <OutbreakAlertCard alert={activeAlert} />
        </section>

        {/* Mid Section: Weekly Incidence Chart + Recent Scans Feed */}
        <section aria-label="Incidence and recent scans" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <WeeklyTrendChart />
          </div>

          <div className="lg:col-span-5">
            <RecentScansFeed />
          </div>
        </section>

        {/* Federated Node Cluster Table */}
        <section aria-label="Node cluster status">
          <NodeClusterStatus />
        </section>

        {/* Agronomist Quick Navigation Bar */}
        <section aria-label="Quick actions" className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-serif text-sm font-bold text-soil dark:text-paper">
            {t('dashboard.quickActions', 'Agronomist Quick Actions')}:
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/heatmap"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-clay/30 bg-paper dark:bg-soil/40 hover:border-forest text-soil dark:text-paper text-xs font-serif font-semibold cursor-pointer transition-colors"
            >
              <span>🗺️</span>
              <span>{t('dashboard.viewHeatmap', 'Open Regional Heatmap')}</span>
              <ChevronRightIcon size={12} />
            </Link>

            <Link
              to="/fl-console"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-clay/30 bg-paper dark:bg-soil/40 hover:border-forest text-soil dark:text-paper text-xs font-serif font-semibold cursor-pointer transition-colors"
            >
              <span>⚙️</span>
              <span>{t('dashboard.viewFlConsole', 'Open FL Console')}</span>
              <ChevronRightIcon size={12} />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default DashboardPage;
