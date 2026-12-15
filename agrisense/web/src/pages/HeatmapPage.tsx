import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RegionalMap } from '../components/heatmap/RegionalMap';
import { EpidemicTimelineSlider } from '../components/heatmap/EpidemicTimelineSlider';
import { HotspotDetailCard } from '../components/heatmap/HotspotDetailCard';
import { UTTARAKHAND_HOTSPOTS, type HeatmapHotspot } from '../mocks/heatmapData';
import { ShieldSafeIcon, TerraceHillIcon } from '../components/common/Icons';
import { useApi } from '../api';

export const HeatmapPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const api = useApi();

  const [selectedCrop, setSelectedCrop] = useState<string>('all');
  const [selectedDisease, setSelectedDisease] = useState<string>('all');
  const [currentDay, setCurrentDay] = useState<number>(20);
  const [selectedHotspot, setSelectedHotspot] = useState<HeatmapHotspot | null>(
    UTTARAKHAND_HOTSPOTS[0]
  );

  useEffect(() => {
    api.getHeatmapData(currentDay, selectedCrop, selectedDisease).catch(() => {});
  }, [api, currentDay, selectedCrop, selectedDisease]);

  // Filtered hotspots based on active crop/pathology filters
  const filteredHotspots = useMemo(() => {
    return UTTARAKHAND_HOTSPOTS.filter((h) => {
      const matchCrop = selectedCrop === 'all' || h.cropId === selectedCrop;
      const matchDisease = selectedDisease === 'all' || h.diseaseId === selectedDisease;
      return matchCrop && matchDisease;
    });
  }, [selectedCrop, selectedDisease]);

  // Calculate total regional detections for the active day
  const totalRegionalDetections = useMemo(() => {
    const dayIndex = Math.min(Math.max(currentDay - 1, 0), 29);
    return filteredHotspots.reduce((sum, h) => sum + (h.timelineDetections[dayIndex] || 0), 0);
  }, [filteredHotspots, currentDay]);

  return (
    <main className="min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-clay/20 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest/10 dark:bg-moss/20 text-forest dark:text-moss text-xs font-mono mb-2">
              <TerraceHillIcon size={14} />
              <span>{isHi ? 'उत्तराखंड पहाड़ी निगरानी' : 'Uttarakhand Terraced Basin • Outbreak Telemetry'}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-soil dark:text-paper">
              {t('heatmap.title', 'Regional Disease Heatmap & Spore Telemetry')}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-soil/75 dark:text-paper/75 max-w-2xl mt-1">
              {t(
                'heatmap.subtitle',
                'Epidemiological surveillance across Uttarakhand hill valleys with 2.5 km privacy fuzzing.'
              )}
            </p>
          </div>

          {/* Privacy Seal */}
          <div className="flex items-center gap-2 bg-paper dark:bg-soil/40 border border-moss/40 px-3.5 py-1.5 rounded-lg text-xs font-mono text-moss self-start md:self-auto">
            <ShieldSafeIcon size={16} />
            <span>2.5 km Privacy Fuzzing</span>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-paper dark:bg-soil/30 border border-clay/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-serif font-bold text-soil dark:text-paper">
              {isHi ? 'फसल:' : 'Crop:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', labelEn: 'All Crops', labelHi: 'सभी फसलें' },
                { id: 'potato', labelEn: 'Potato', labelHi: 'आलू' },
                { id: 'wheat', labelEn: 'Wheat', labelHi: 'गेहूं' },
                { id: 'apple', labelEn: 'Apple', labelHi: 'सेब' },
                { id: 'tomato', labelEn: 'Tomato', labelHi: 'टमाटर' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCrop(c.id)}
                  className={`px-3 py-1 rounded-md font-serif transition-colors cursor-pointer ${
                    selectedCrop === c.id
                      ? 'bg-forest text-paper font-semibold'
                      : 'bg-paper dark:bg-soil/40 border border-clay/30 text-soil dark:text-paper hover:border-clay/60'
                  }`}
                >
                  {isHi ? c.labelHi : c.labelEn}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-clay/30 hidden sm:block" />

            <span className="font-serif font-bold text-soil dark:text-paper">
              {isHi ? 'रोग:' : 'Pathology:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', labelEn: 'All Pathologies', labelHi: 'सभी रोग' },
                { id: 'potato-late-blight', labelEn: 'Late Blight', labelHi: 'पछेती झुलसा' },
                { id: 'wheat-rust', labelEn: 'Stripe Rust', labelHi: 'पीला रतुआ' },
                { id: 'apple-scab', labelEn: 'Apple Scab', labelHi: 'सेब स्कैब' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDisease(d.id)}
                  className={`px-3 py-1 rounded-md font-serif transition-colors cursor-pointer ${
                    selectedDisease === d.id
                      ? 'bg-terracotta text-paper font-semibold'
                      : 'bg-paper dark:bg-soil/40 border border-clay/30 text-soil dark:text-paper hover:border-clay/60'
                  }`}
                >
                  {isHi ? d.labelHi : d.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-clay font-mono text-[11px]">
            <span>{filteredHotspots.length} active valley hotspots</span>
          </div>
        </div>

        {/* Map + Inspector Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Leaflet Interactive Map */}
          <div className="lg:col-span-8">
            <RegionalMap
              hotspots={filteredHotspots}
              selectedHotspotId={selectedHotspot?.id || null}
              onSelectHotspot={(hotspot) => setSelectedHotspot(hotspot)}
              currentDay={currentDay}
            />
          </div>

          {/* Right: Selected Hotspot Details */}
          <div className="lg:col-span-4">
            <HotspotDetailCard
              hotspot={selectedHotspot}
              currentDay={currentDay}
            />
          </div>
        </div>

        {/* 30-Day Temporal Progression Slider */}
        <EpidemicTimelineSlider
          currentDay={currentDay}
          onDayChange={(day) => setCurrentDay(day)}
          totalRegionalDetections={totalRegionalDetections}
        />
      </div>
    </main>
  );
};

export default HeatmapPage;
