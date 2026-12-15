/**
 * Uttarakhand Regional Outbreak Hotspot Telemetry
 * Real hill coordinates with 2.5km privacy fuzzing applied to protect farm boundaries.
 */

export interface HeatmapHotspot {
  id: string;
  nameEn: string;
  nameHi: string;
  district: string;
  lat: number;
  lng: number;
  altitude: string;
  cropId: 'wheat' | 'potato' | 'apple' | 'tomato';
  cropEn: string;
  cropHi: string;
  diseaseId: 'wheat-rust' | 'potato-late-blight' | 'apple-scab' | 'tomato-early-blight';
  diseaseEn: string;
  diseaseHi: string;
  pathogen: string;
  severity: 'high' | 'moderate' | 'low';
  colorHex: string;
  radiusKm: number;
  advisoryEn: string;
  advisoryHi: string;
  // Day-by-day cumulative detections over 30 days
  timelineDetections: number[];
}

export const UTTARAKHAND_HOTSPOTS: HeatmapHotspot[] = [
  {
    id: 'hotspot-mukteshwar',
    nameEn: 'Mukteshwar Ridge & Valley',
    nameHi: 'मुक्तेश्वर घाटी व धार',
    district: 'Nainital',
    lat: 29.472,
    lng: 79.648,
    altitude: '2,170m',
    cropId: 'potato',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseId: 'potato-late-blight',
    diseaseEn: 'Late Blight',
    diseaseHi: 'पछेती झुलसा',
    pathogen: 'Phytophthora infestans',
    severity: 'high',
    colorHex: '#C4582F', // Terracotta
    radiusKm: 12,
    advisoryEn: 'High humidity and cold mountain fog. Preventative Bordeaux mixture (1%) spray recommended immediately.',
    advisoryHi: 'घने कोहरे और नमी के कारण संक्रमण का जोखिम। 1% बोर्डो मिश्रण का छिड़काव तुरंत करें।',
    timelineDetections: [
      2, 2, 3, 3, 4, 5, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 25, 26, 26, 27
    ],
  },
  {
    id: 'hotspot-chamoli',
    nameEn: 'Chamoli Terraced Slopes',
    nameHi: 'चमोली सीढ़ीदार खेत',
    district: 'Chamoli',
    lat: 30.410,
    lng: 79.330,
    altitude: '1,850m',
    cropId: 'wheat',
    cropEn: 'Wheat',
    cropHi: 'गेहूं',
    diseaseId: 'wheat-rust',
    diseaseEn: 'Stripe Rust',
    diseaseHi: 'पीला रतुआ',
    pathogen: 'Puccinia striiformis',
    severity: 'high',
    colorHex: '#E0A100', // Marigold
    radiusKm: 9,
    advisoryEn: 'Yellow stripe pustules spreading along upper terraces. Neem-cow urine bio-extract or Propiconazole 25% EC advised.',
    advisoryHi: 'ऊपरी सीढ़ीदार खेतों में पीली धारियां। नीम-गोमूत्र काढ़ा या प्रोपिकोनाज़ोल का छिड़काव करें।',
    timelineDetections: [
      0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 16, 16, 17
    ],
  },
  {
    id: 'hotspot-ramgarh',
    nameEn: 'Ramgarh Fruit Belt',
    nameHi: 'रामगढ़ फल पट्टी',
    district: 'Nainital',
    lat: 29.430,
    lng: 79.550,
    altitude: '1,720m',
    cropId: 'apple',
    cropEn: 'Apple',
    cropHi: 'सेब',
    diseaseId: 'apple-scab',
    diseaseEn: 'Apple Scab',
    diseaseHi: 'सेब का स्कैब',
    pathogen: 'Venturia inaequalis',
    severity: 'moderate',
    colorHex: '#5C7A3E', // Moss
    radiusKm: 10,
    advisoryEn: 'Olive-green velvety spots appearing on young leaves. Apply lime sulfur or Difenoconazole within 48h of rainfall.',
    advisoryHi: 'नई पत्तियों पर मखमली जैतूनी धब्बे। बारिश के 48 घंटों में चूना-सल्फर या डाइफेनोकोनाज़ोल का उपयोग करें।',
    timelineDetections: [
      1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12, 12, 13, 13
    ],
  },
  {
    id: 'hotspot-almora',
    nameEn: 'Hawalbagh Organic Valley',
    nameHi: 'हवालबाग घाटी',
    district: 'Almora',
    lat: 29.610,
    lng: 79.650,
    altitude: '1,640m',
    cropId: 'tomato',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    diseaseId: 'tomato-early-blight',
    diseaseEn: 'Early Blight',
    diseaseHi: 'अगेती झुलसा',
    pathogen: 'Alternaria solani',
    severity: 'moderate',
    colorHex: '#C4582F', // Terracotta
    radiusKm: 6,
    advisoryEn: 'Concentric ring lesions observed on lower leaves. Spray Trichoderma viride and mulch terraces with pine needles.',
    advisoryHi: 'निचली पत्तियों पर गोल छल्लेनुमा धब्बे। ट्राइकोडर्मा का छिड़काव करें और चीड़ की पत्तियों से पलवार करें।',
    timelineDetections: [
      0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 10
    ],
  },
  {
    id: 'hotspot-joshimath',
    nameEn: 'Joshimath High Alpine Slopes',
    nameHi: 'जोशीमठ उच्च ढलान',
    district: 'Chamoli',
    lat: 30.550,
    lng: 79.570,
    altitude: '2,240m',
    cropId: 'potato',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseId: 'potato-late-blight',
    diseaseEn: 'Late Blight (Upward Spread)',
    diseaseHi: 'पछेती झुलसा (ऊंचाई की ओर)',
    pathogen: 'Phytophthora infestans',
    severity: 'high',
    colorHex: '#C4582F', // Terracotta
    radiusKm: 7,
    advisoryEn: 'Spore transport recorded across higher mountain ridges. Early preventative ridge inspection recommended.',
    advisoryHi: 'हवा के साथ बीजाणु ऊपरी चोटियों तक पहुंचे। सीढ़ीदार खेतों में प्रारंभिक जल निकासी व जांच करें।',
    timelineDetections: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7
    ],
  },
];
