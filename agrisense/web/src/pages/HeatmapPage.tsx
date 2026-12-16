import React, { useState, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { RegionalMap } from '../components/heatmap/RegionalMap';
import { EpidemicTimelineSlider } from '../components/heatmap/EpidemicTimelineSlider';
import { HotspotDetailCard } from '../components/heatmap/HotspotDetailCard';
import { UTTARAKHAND_HOTSPOTS, type HeatmapHotspot } from '../mocks/heatmapData';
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

  const visibleHotspot = filteredHotspots.find(h => h.id === selectedHotspot?.id) ?? filteredHotspots[0] ?? null;

  // Calculate total regional detections for the active day
  const totalRegionalDetections = useMemo(() => {
    const dayIndex = Math.min(Math.max(currentDay - 1, 0), 29);
    return filteredHotspots.reduce((sum, h) => sum + (h.timelineDetections[dayIndex] || 0), 0);
  }, [filteredHotspots, currentDay]);

  return (
    <main className="min-h-screen bg-paper dark:bg-paper text-soil dark:text-soil transition-colors pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 space-y-6">
        {/* Header */}
        <header><h1 className="cd-page-title">{t('heatmap.title')}</h1>
          <p className="cd-scan-tip">{t('heatmap.subtitle')}</p></header>

        <div className="flex flex-wrap gap-4">
          <label className="grid gap-1 text-sm">{isHi ? 'फ़सल' : 'Crop'}
            <select value={selectedCrop} onChange={e => setSelectedCrop(e.target.value)} className="cd-select">
              {[['all','All crops','सभी फ़सलें'],['potato','Potato','आलू'],['wheat','Wheat','गेहूँ'],['apple','Apple','सेब'],['tomato','Tomato','टमाटर']].map(([id,en,hi]) =>
                <option key={id} value={id}>{isHi ? hi : en}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">{isHi ? 'रोग' : 'Disease'}
            <select value={selectedDisease} onChange={e => setSelectedDisease(e.target.value)} className="cd-select">
              {[['all','All diseases','सभी रोग'],['potato-late-blight','Late Blight','पछेती झुलसा'],['wheat-rust','Stripe Rust','पीला रतुआ'],['apple-scab','Apple Scab','सेब स्कैब']].map(([id,en,hi]) =>
                <option key={id} value={id}>{isHi ? hi : en}</option>)}
            </select>
          </label>
        </div>
        {/* 30-Day Temporal Progression Slider */}
        <EpidemicTimelineSlider
          currentDay={currentDay}
          onDayChange={(day) => setCurrentDay(day)}
          totalRegionalDetections={totalRegionalDetections}
        />

        {/* Map + Inspector Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Leaflet Interactive Map */}
          <div className="lg:col-span-8">
            <RegionalMap
              hotspots={filteredHotspots}
              selectedHotspotId={visibleHotspot?.id || null}
              onSelectHotspot={(hotspot) => setSelectedHotspot(hotspot)}
              currentDay={currentDay}
            />
          </div>

          {/* Right: Selected Hotspot Details */}
          <div className="lg:col-span-4">
            <HotspotDetailCard
              hotspot={visibleHotspot}
              currentDay={currentDay}
            />
          </div>
        </div>
      </div>
    </main>
  );
};

export default HeatmapPage;
