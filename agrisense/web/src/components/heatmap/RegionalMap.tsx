import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { type HeatmapHotspot } from '../../mocks/heatmapData';

interface RegionalMapProps {
  hotspots: HeatmapHotspot[];
  selectedHotspotId: string | null;
  onSelectHotspot: (hotspot: HeatmapHotspot) => void;
  currentDay: number; // 1 to 30
}

export const RegionalMap: React.FC<RegionalMapProps> = ({
  hotspots,
  selectedHotspotId,
  onSelectHotspot,
  currentDay,
}) => {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Center on Uttarakhand Kumaon/Garhwal transition (~30.0N, 79.5E)
      const map = L.map(mapContainerRef.current, {
        center: [30.0, 79.5],
        zoom: 9,
        minZoom: 8,
        maxZoom: 13,
        zoomControl: true,
        attributionControl: false,
      });

      // Muted CartoDB Voyager or OpenStreetMap tile layer that harmonizes with paper palette
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd',
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      layerGroupRef.current = layerGroup;
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Hotspot Circles whenever hotspots, selectedHotspotId, or currentDay changes
  useEffect(() => {
    if (!mapInstanceRef.current || !layerGroupRef.current) return;

    const layerGroup = layerGroupRef.current;
    layerGroup.clearLayers();

    hotspots.forEach((hotspot) => {
      const dayIndex = Math.min(Math.max(currentDay - 1, 0), 29);
      const detections = hotspot.timelineDetections[dayIndex] || 0;
      const isSelected = selectedHotspotId === hotspot.id;

      // Don't render circle if 0 detections on current day
      if (detections === 0) return;

      // Outer advisory perimeter circle (pulsing feel)
      const perimeterRadiusMeters = hotspot.radiusKm * 800; // in meters for map scale
      const perimeterCircle = L.circle([hotspot.lat, hotspot.lng], {
        radius: perimeterRadiusMeters,
        color: hotspot.colorHex,
        weight: isSelected ? 2.5 : 1.25,
        dashArray: '6, 6',
        fillColor: hotspot.colorHex,
        fillOpacity: isSelected ? 0.22 : 0.08,
      });

      // Core outbreak epicenter circle (scaled by detections)
      const coreRadius = Math.min(Math.max(detections * 300, 1800), 7000);
      const coreCircle = L.circle([hotspot.lat, hotspot.lng], {
        radius: coreRadius,
        color: hotspot.colorHex,
        weight: isSelected ? 3 : 1.5,
        fillColor: hotspot.colorHex,
        fillOpacity: isSelected ? 0.75 : 0.45,
      });

      // Click binding
      coreCircle.on('click', () => {
        onSelectHotspot(hotspot);
      });
      perimeterCircle.on('click', () => {
        onSelectHotspot(hotspot);
      });

      // Custom styled HTML marker badge
      const icon = L.divIcon({
        className: 'custom-map-pill',
        html: `
          <div style="
            background: #2B2118;
            color: #F4EFE4;
            padding: 2px 7px;
            border-radius: 9999px;
            font-family: monospace;
            font-size: 11px;
            font-weight: bold;
            border: 2px solid ${hotspot.colorHex};
            white-space: nowrap;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            transform: translate(-50%, -120%);
            cursor: pointer;
          ">
            <span>${detections} ${isHi ? 'पुष्ट' : 'cases'}</span>
          </div>
        `,
        iconSize: [0, 0],
      });

      const marker = L.marker([hotspot.lat, hotspot.lng], { icon });
      marker.on('click', () => onSelectHotspot(hotspot));

      layerGroup.addLayer(perimeterCircle);
      layerGroup.addLayer(coreCircle);
      layerGroup.addLayer(marker);
    });
  }, [hotspots, selectedHotspotId, currentDay, onSelectHotspot, isHi]);

  return (
    <div className="relative w-full h-[450px] sm:h-[540px] rounded-2xl overflow-hidden border-2 border-forest dark:border-moss shadow-md bg-paper">
      {/* Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Map Legend Overlay */}
      <div className="absolute top-4 right-4 z-[400] bg-paper/95 dark:bg-soil/95 backdrop-blur-xs p-3 rounded-xl border border-clay/30 shadow-md text-xs font-serif max-w-[200px] pointer-events-auto">
        <span className="font-bold uppercase tracking-wider text-[10px] text-clay block mb-2 font-mono">
          {isHi ? 'मानचित्र संकेतक' : 'Cluster Legend'}
        </span>
        <div className="space-y-1.5 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-terracotta border border-terracotta" />
            <span className="text-soil dark:text-paper">{isHi ? 'पछेती झुलसा' : 'Late Blight (High)'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-marigold border border-marigold" />
            <span className="text-soil dark:text-paper">{isHi ? 'पीला रतुआ' : 'Stripe Rust (High)'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-moss border border-moss" />
            <span className="text-soil dark:text-paper">{isHi ? 'सेब का स्कैब' : 'Apple Scab (Mod)'}</span>
          </div>
        </div>

        <div className="mt-2.5 pt-2 border-t border-clay/20 text-[10px] font-mono text-clay">
          <span>{isHi ? 'दशमलव वृत्त = 2.5 किमी फज़िंग' : 'Dashed ring = 2.5km fuzzed perimeter'}</span>
        </div>
      </div>
    </div>
  );
};
