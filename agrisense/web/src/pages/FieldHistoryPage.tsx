import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BeforeAfterSlider } from '../components/history/BeforeAfterSlider';
import { ScanTimelineFeed } from '../components/history/ScanTimelineFeed';
import { StatCard } from '../components/dashboard/StatCard';
import { FIELD_PLOTS, FIELD_HISTORY_ENTRIES, type FieldPlot, type FieldHistoryEntry } from '../mocks/fieldHistoryData';
import { TerraceHillIcon, NotebookIcon, CheckStampIcon } from '../components/common/Icons';

export const FieldHistoryPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const [selectedPlotId, setSelectedPlotId] = useState<string>('all');

  const filteredEntries = useMemo(() => {
    if (selectedPlotId === 'all') return FIELD_HISTORY_ENTRIES;
    return FIELD_HISTORY_ENTRIES.filter((e: FieldHistoryEntry) => e.plotId === selectedPlotId);
  }, [selectedPlotId]);

  return (
    <main className="min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-clay/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest/10 dark:bg-moss/20 text-forest dark:text-moss text-xs font-mono mb-2">
              <TerraceHillIcon size={14} />
              <span>{isHi ? 'सीढ़ीदार खेत डायरी • उपचार परिणाम' : 'Terraced Field Plots • Treatment Recovery'}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-soil dark:text-paper">
              {t('history.title', 'Field History & Treatment Journal')}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-soil/75 dark:text-paper/75 max-w-2xl mt-1">
              {t(
                'history.subtitle',
                'Track leaf diagnoses, treatment response, and recovery timelines across your terrace plots.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-paper dark:bg-soil/40 border border-moss/40 px-3.5 py-1.5 rounded-lg text-xs font-mono text-moss self-start md:self-auto">
            <CheckStampIcon size={16} />
            <span>ICAR Treatment Compliance</span>
          </div>
        </div>

        {/* Plot Selector Filter Toolbar */}
        <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif font-bold text-soil dark:text-paper">
              {t('history.plotFilter', 'Filter by Field Plot')}:
            </span>
            <button
              type="button"
              onClick={() => setSelectedPlotId('all')}
              className={`px-3 py-1 rounded-md font-serif transition-colors cursor-pointer ${
                selectedPlotId === 'all'
                  ? 'bg-forest text-paper font-semibold'
                  : 'bg-paper dark:bg-soil/40 border border-clay/30 text-soil dark:text-paper hover:border-clay/60'
              }`}
            >
              {t('history.allPlots', 'All Terrace Plots')}
            </button>
            {FIELD_PLOTS.map((plot: FieldPlot) => (
              <button
                key={plot.id}
                type="button"
                onClick={() => setSelectedPlotId(plot.id)}
                className={`px-3 py-1 rounded-md font-serif transition-colors cursor-pointer ${
                  selectedPlotId === plot.id
                    ? 'bg-forest text-paper font-semibold'
                    : 'bg-paper dark:bg-soil/40 border border-clay/30 text-soil dark:text-paper hover:border-clay/60'
                }`}
              >
                {isHi ? plot.nameHi : plot.nameEn}
              </button>
            ))}
          </div>
        </div>

        {/* 3 Metric Stat Cards */}
        <section aria-label="Field plot statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Monitored Terraces"
            value="4 Plots"
            stampText={isHi ? 'सत्यापित' : 'VERIFIED'}
            stampVariant="measured"
            footnote="Mukteshwar, Chamoli, Ramgarh, Almora"
            icon={<TerraceHillIcon size={20} />}
          />

          <StatCard
            label={t('history.scansCount', 'Logged Terrace Inferences')}
            value="23 Scans"
            stampText={isHi ? 'पुष्ट' : 'CONFIRMED'}
            stampVariant="confirmed"
            footnote="Sequential inspection records with GPS"
            icon={<NotebookIcon size={20} />}
          />

          <StatCard
            label={t('history.recoveryRate', 'Recovery & Lesion Arrest Rate')}
            value="84%"
            stampText={isHi ? 'प्रमाणित' : 'MEASURED'}
            stampVariant="measured"
            footnote="Within 7-10 days of bio-control or Bordeaux spray"
            icon={<CheckStampIcon size={20} />}
          />
        </section>

        {/* Before / After Treatment Response Slider */}
        <section aria-label="Before and after comparison">
          <BeforeAfterSlider />
        </section>

        {/* Chronological Scan Ledger */}
        <section aria-label="Chronological field scan timeline">
          <ScanTimelineFeed entries={filteredEntries} />
        </section>
      </div>
    </main>
  );
};

export default FieldHistoryPage;
