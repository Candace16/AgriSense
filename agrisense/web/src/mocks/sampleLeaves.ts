/**
 * Bundled Field Leaf Samples for Instant In-Browser Demo
 * Embedded as self-contained SVG vectors to guarantee offline reliability.
 */

// MOCK: Bundled offline leaf specimen vectors for demo testing
export interface SampleLeafSpecimen {
  id: string;
  cropEn: string;
  cropHi: string;
  diseaseEn: string;
  diseaseHi: string;
  confidence: number;
  severity: 'low' | 'moderate' | 'high';
  state: 'confident' | 'uncertain' | 'healthy';
  svgDataUri: string;
  location: string;
}

// Potato Leaf with Late Blight Lesions
const potatoLateBlightSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="%23EFE9DC"/><path d="M150 40 C210 70 240 140 220 220 C200 280 150 270 140 280 C130 270 80 280 60 220 C40 140 70 70 130 40 Z" fill="%23688C4B"/><path d="M140 40 Q145 160 145 280" stroke="%23476332" stroke-width="4" fill="none"/><circle cx="120" cy="130" r="28" fill="%233A2B1D" opacity="0.9"/><circle cx="120" cy="130" r="34" stroke="%23A18335" stroke-width="4" fill="none" opacity="0.8"/><circle cx="180" cy="180" r="22" fill="%232D2014" opacity="0.88"/><circle cx="180" cy="180" r="26" stroke="%23A18335" stroke-width="3" fill="none" opacity="0.75"/></svg>`;

// Apple Leaf with Apple Scab Lesions
const appleScabSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="%23EFE9DC"/><path d="M150 30 C230 60 250 160 210 230 C170 280 150 270 145 285 C140 270 120 280 80 230 C40 160 60 60 140 30 Z" fill="%23587D3E"/><path d="M145 30 Q147 150 145 285" stroke="%23385226" stroke-width="3" fill="none"/><circle cx="110" cy="100" r="14" fill="%23242A1D"/><circle cx="170" cy="130" r="18" fill="%231E2417"/><circle cx="135" cy="190" r="22" fill="%231E2417"/><circle cx="100" cy="160" r="12" fill="%23242A1D"/></svg>`;

// Wheat Leaf with Golden Rust Pustules
const wheatRustSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="%23EFE9DC"/><path d="M130 15 C150 60 165 180 145 285 C135 285 125 180 120 15 Z" fill="%238FA84E"/><line x1="135" y1="15" x2="135" y2="285" stroke="%235C7328" stroke-width="2"/><ellipse cx="135" cy="90" rx="4" ry="14" fill="%23C4582F"/><ellipse cx="132" cy="130" rx="3.5" ry="12" fill="%23D96B36"/><ellipse cx="138" cy="170" rx="4" ry="16" fill="%23C4582F"/><ellipse cx="134" cy="220" rx="3" ry="10" fill="%23D96B36"/></svg>`;

export const SAMPLE_SPECIMENS: SampleLeafSpecimen[] = [
  {
    id: 'specimen-wheat-rust',
    cropEn: 'Wheat',
    cropHi: 'गेहूं',
    diseaseEn: 'Common Rust (Puccinia sorghi)',
    diseaseHi: 'गेहूं का रतुआ (गेरुआ)',
    confidence: 0.934,
    severity: 'high',
    state: 'confident',
    svgDataUri: wheatRustSvg,
    location: 'Chamoli Terraces, 1850m',
  },
  {
    id: 'specimen-potato-blight',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseEn: 'Late Blight (Phytophthora infestans)',
    diseaseHi: 'आलू का पछेती झुलसा',
    confidence: 0.952,
    severity: 'high',
    state: 'confident',
    svgDataUri: potatoLateBlightSvg,
    location: 'Mukteshwar Valley, 2100m',
  },
  {
    id: 'specimen-apple-scab',
    cropEn: 'Apple',
    cropHi: 'सेब',
    diseaseEn: 'Apple Scab (Venturia inaequalis)',
    diseaseHi: 'सेब का स्कैब (पपड़ी रोग)',
    confidence: 0.898,
    severity: 'moderate',
    state: 'confident',
    svgDataUri: appleScabSvg,
    location: 'Ramgarh Apple Belt, 1720m',
  },
  {
    id: 'specimen-tomato-healthy',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    diseaseEn: 'Healthy Leaf (No Pathology)',
    diseaseHi: 'स्वस्थ पत्ती (कोई रोग नहीं)',
    confidence: 0.985,
    severity: 'low',
    state: 'healthy',
    svgDataUri: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="%23EFE9DC"/><path d="M150 35 C220 55 240 145 210 220 C185 270 150 265 145 280 C140 265 105 270 80 220 C50 145 70 55 140 35 Z" fill="%234E8238"/><path d="M145 35 Q147 150 145 280" stroke="%23305620" stroke-width="3" fill="none"/><path d="M145 100 Q180 85 200 95" stroke="%23305620" stroke-width="2" fill="none"/><path d="M145 150 Q185 135 205 150" stroke="%23305620" stroke-width="2" fill="none"/><path d="M145 120 Q105 105 85 115" stroke="%23305620" stroke-width="2" fill="none"/><path d="M145 170 Q100 155 80 170" stroke="%23305620" stroke-width="2" fill="none"/></svg>`,
    location: 'Bhowali Vegetable Terraces, 1650m',
  },
  {
    id: 'specimen-blurry-uncertain',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseEn: 'Uncertain / Low Contrast Specimen',
    diseaseHi: 'अस्पष्ट पत्ती / धुंधली फ़ोटो',
    confidence: 0.442,
    severity: 'low',
    state: 'uncertain',
    svgDataUri: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="%23DCD7CB"/><circle cx="150" cy="150" r="110" fill="%23A1B28C" opacity="0.6"/><circle cx="140" cy="130" r="70" fill="%23BCCAA9" opacity="0.7"/><ellipse cx="160" cy="170" rx="60" ry="40" fill="%238E9F7A" opacity="0.5"/><text x="150" y="155" font-family="monospace" font-size="14" fill="%235C6654" text-anchor="middle">[BLURRED FIELD SPECIMEN]</text></svg>`,
    location: 'Joshimath Mountain Plot, 2200m',
  },
];
