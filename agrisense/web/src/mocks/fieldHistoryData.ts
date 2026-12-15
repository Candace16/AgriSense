/**
 * Field History & Treatment Journal Data
 * Grounded in Uttarakhand terrace plots with before/after agronomic recovery states.
 */

export interface FieldPlot {
  id: string;
  nameEn: string;
  nameHi: string;
  village: string;
  district: string;
  cropEn: string;
  cropHi: string;
  altitude: string;
  totalScans: number;
}

export interface FieldHistoryEntry {
  id: string;
  plotId: string;
  plotName: string;
  date: string;
  cropEn: string;
  cropHi: string;
  diseaseEn: string;
  diseaseHi: string;
  confidence: number;
  severity: 'high' | 'moderate' | 'low';
  treatmentPrescribed: string;
  treatmentApplied: string;
  treatmentDate?: string;
  status: 'recovered' | 'in_treatment' | 'healthy';
  agronomistSignOff?: string;
  thumbnailSvg: string;
}

export const FIELD_PLOTS: FieldPlot[] = [
  {
    id: 'mukteshwar-plot-03',
    nameEn: 'Mukteshwar Upper Terrace (Plot 3)',
    nameHi: 'मुक्तेश्वर ऊपरी सीढ़ीदार खेत (प्लॉट 3)',
    village: 'Mukteshwar',
    district: 'Nainital',
    cropEn: 'Potato',
    cropHi: 'आलू',
    altitude: '2,170m',
    totalScans: 8,
  },
  {
    id: 'chamoli-plot-01',
    nameEn: 'Gopeshwar Terrace Ridge (Plot 1)',
    nameHi: 'गोपेश्वर सीढ़ीदार ढलान (प्लॉट 1)',
    village: 'Gopeshwar',
    district: 'Chamoli',
    cropEn: 'Wheat',
    cropHi: 'गेहूं',
    altitude: '1,850m',
    totalScans: 6,
  },
  {
    id: 'ramgarh-plot-02',
    nameEn: 'Ramgarh Orchard Terraces (Plot 2)',
    nameHi: 'रामगढ़ बागान सीढ़ीदार खेत (प्लॉट 2)',
    village: 'Ramgarh',
    district: 'Nainital',
    cropEn: 'Apple',
    cropHi: 'सेब',
    altitude: '1,720m',
    totalScans: 5,
  },
  {
    id: 'almora-plot-04',
    nameEn: 'Hawalbagh River Basin (Plot 4)',
    nameHi: 'हवालबाग नदी घाटी (प्लॉट 4)',
    village: 'Hawalbagh',
    district: 'Almora',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    altitude: '1,640m',
    totalScans: 4,
  },
];

// Day 0: Active expanding Late Blight lesion on Potato leaf
export const LEAF_BEFORE_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%23EFE9DC"/><path d="M200 40 C280 80 320 180 290 290 C260 360 200 350 190 370 C180 350 110 360 80 290 C50 180 90 80 180 40 Z" fill="%23688C4B"/><path d="M190 40 Q195 200 190 370" stroke="%23476332" stroke-width="5" fill="none"/><circle cx="160" cy="180" r="42" fill="%233A2B1D" opacity="0.95"/><circle cx="160" cy="180" r="50" stroke="%23C4582F" stroke-width="5" fill="none" opacity="0.85"/><circle cx="230" cy="240" r="32" fill="%232D2014" opacity="0.92"/><circle cx="230" cy="240" r="38" stroke="%23E0A100" stroke-width="4" fill="none" opacity="0.8"/><text x="200" y="385" font-family="monospace" font-size="12" fill="%23C4582F" text-anchor="middle" font-weight="bold">[DAY 0: EXPANDING WATER-SOAKED LESION]</text></svg>`;

// Day 7: Necrosis arrested after Bordeaux mixture spray
export const LEAF_AFTER_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%23EFE9DC"/><path d="M200 40 C280 80 320 180 290 290 C260 360 200 350 190 370 C180 350 110 360 80 290 C50 180 90 80 180 40 Z" fill="%23567D38"/><path d="M190 40 Q195 200 190 370" stroke="%23385422" stroke-width="5" fill="none"/><circle cx="160" cy="180" r="30" fill="%232B2118" opacity="0.85"/><circle cx="160" cy="180" r="30" stroke="%238E7E70" stroke-width="3" fill="none"/><circle cx="230" cy="240" r="22" fill="%232B2118" opacity="0.85"/><path d="M140 140 Q150 160 135 180" stroke="%23567D38" stroke-width="4" fill="none"/><text x="200" y="385" font-family="monospace" font-size="12" fill="%235C7A3E" text-anchor="middle" font-weight="bold">[DAY 7: HARDENED SCAR • SPREAD ARRESTED]</text></svg>`;

export const FIELD_HISTORY_ENTRIES: FieldHistoryEntry[] = [
  {
    id: 'entry-01',
    plotId: 'mukteshwar-plot-03',
    plotName: 'Mukteshwar Upper Terrace (Plot 3)',
    date: '23 Oct 2026',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseEn: 'Late Blight (Arrested)',
    diseaseHi: 'पछेती झुलसा (नियंत्रित)',
    confidence: 0.94,
    severity: 'low',
    treatmentPrescribed: 'Bordeaux Mixture (1:1:100) or Copper Oxychloride 50 WP',
    treatmentApplied: 'Applied 1% Bordeaux mixture on 17 Oct; foliar inspection confirmed clean margin',
    treatmentDate: '17 Oct 2026',
    status: 'recovered',
    agronomistSignOff: 'Dr. Joshi (KVK Mukteshwar)',
    thumbnailSvg: LEAF_AFTER_SVG,
  },
  {
    id: 'entry-02',
    plotId: 'mukteshwar-plot-03',
    plotName: 'Mukteshwar Upper Terrace (Plot 3)',
    date: '16 Oct 2026',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseEn: 'Late Blight (Active)',
    diseaseHi: 'पछेती झुलसा (सक्रिय)',
    confidence: 0.96,
    severity: 'high',
    treatmentPrescribed: 'Immediate 1% Bordeaux Mixture Spray; ensure underside coverage',
    treatmentApplied: 'Scheduled for early morning spray following mountain mist clearing',
    treatmentDate: '17 Oct 2026',
    status: 'in_treatment',
    agronomistSignOff: 'S. Negi (Extension Agronomist)',
    thumbnailSvg: LEAF_BEFORE_SVG,
  },
  {
    id: 'entry-03',
    plotId: 'chamoli-plot-01',
    plotName: 'Gopeshwar Terrace Ridge (Plot 1)',
    date: '20 Oct 2026',
    cropEn: 'Wheat',
    cropHi: 'गेहूं',
    diseaseEn: 'Stripe Rust (Puccinia striiformis)',
    diseaseHi: 'पीला रतुआ (गेरुआ)',
    confidence: 0.93,
    severity: 'high',
    treatmentPrescribed: 'Neem-Cow Urine Bio-Extract (10%) + Propiconazole 25% EC (1ml/L)',
    treatmentApplied: 'Bio-extract sprayed on 21 Oct across 3 terrace tiers',
    treatmentDate: '21 Oct 2026',
    status: 'in_treatment',
    agronomistSignOff: 'Dr. Rawat (KVK Chamoli)',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M26 4 C32 15 35 45 30 58 C28 58 24 45 22 4 Z" fill="%238FA84E"/><circle cx="28" cy="20" r="3" fill="%23C4582F"/><circle cx="27" cy="35" r="3" fill="%23C4582F"/></svg>`,
  },
  {
    id: 'entry-04',
    plotId: 'ramgarh-plot-02',
    plotName: 'Ramgarh Orchard Terraces (Plot 2)',
    date: '18 Oct 2026',
    cropEn: 'Apple',
    cropHi: 'सेब',
    diseaseEn: 'Apple Scab (Venturia inaequalis)',
    diseaseHi: 'सेब का स्कैब',
    confidence: 0.90,
    severity: 'moderate',
    treatmentPrescribed: 'Liquid Lime Sulfur (20ml / 10L water) or Difenoconazole 25% EC',
    treatmentApplied: 'Lime sulfur spray applied post-rain shower; fruit set inspected',
    treatmentDate: '19 Oct 2026',
    status: 'recovered',
    agronomistSignOff: 'Dr. Bisht (Horticulture Officer)',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 6 C48 12 52 32 44 46 C36 56 32 54 30 57 C28 54 24 56 16 46 C8 32 12 12 28 6 Z" fill="%23587D3E"/><circle cx="22" cy="20" r="4" fill="%23242A1D"/></svg>`,
  },
  {
    id: 'entry-05',
    plotId: 'almora-plot-04',
    plotName: 'Hawalbagh River Basin (Plot 4)',
    date: '15 Oct 2026',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    diseaseEn: 'Healthy Leaf Specimen',
    diseaseHi: 'स्वस्थ पत्ती',
    confidence: 0.98,
    severity: 'low',
    treatmentPrescribed: 'Preventative Jeevamrit Soil Inoculation & Organic Composting',
    treatmentApplied: 'Routine fortnightly Jeevamrit liquid poured along terrace furrows',
    treatmentDate: '15 Oct 2026',
    status: 'healthy',
    agronomistSignOff: 'Organic Farming Cell (Almora)',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 7 C44 11 48 29 42 44 C37 54 30 53 29 56 C28 53 21 54 16 44 C10 29 14 11 28 7 Z" fill="%234E8238"/><line x1="29" y1="7" x2="29" y2="56" stroke="%23305620" stroke-width="2"/></svg>`,
  },
];
