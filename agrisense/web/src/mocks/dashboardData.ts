/**
 * Mock Data for AgriSense Dashboard
 * Grounded in Uttarakhand pilot specifications: 5 hill nodes across Kumaon & Garhwal.
 */

export interface DashboardNode {
  id: number;
  name: string;
  village: string;
  district: string;
  altitude: string;
  crops: string[];
  status: 'training' | 'idle' | 'syncing';
  localSamples: number;
  lastRoundContribution: string;
}

export interface DashboardScanItem {
  id: string;
  cropEn: string;
  cropHi: string;
  diseaseEn: string;
  diseaseHi: string;
  confidence: number;
  severity: 'low' | 'moderate' | 'high';
  village: string;
  district: string;
  altitude: string;
  timestamp: string;
  confirmedBy?: string;
  thumbnailSvg: string;
}

export interface DashboardAlert {
  id: string;
  diseaseEn: string;
  diseaseHi: string;
  pathogen: string;
  cropEn: string;
  cropHi: string;
  zone: string;
  district: string;
  radiusKm: number;
  detections: number;
  severity: 'high' | 'moderate';
  advisoryEn: string;
  advisoryHi: string;
  date: string;
}

export interface WeeklyTrendPoint {
  day: string;
  dayHi: string;
  rust: number;
  lateBlight: number;
  appleScab: number;
  earlyBlight: number;
  healthy: number;
}

export const PILOT_NODES: DashboardNode[] = [
  {
    id: 1,
    name: 'Mukteshwar KVK Node',
    village: 'Mukteshwar Ridge',
    district: 'Nainital',
    altitude: '2,170m',
    crops: ['Potato', 'Apple'],
    status: 'training',
    localSamples: 340,
    lastRoundContribution: 'Round 14 (+2.1 kB weights)',
  },
  {
    id: 2,
    name: 'Chamoli Terraces Node',
    village: 'Gopeshwar Slopes',
    district: 'Chamoli',
    altitude: '1,850m',
    crops: ['Wheat', 'Finger Millet'],
    status: 'idle',
    localSamples: 295,
    lastRoundContribution: 'Round 14 (+2.1 kB weights)',
  },
  {
    id: 3,
    name: 'Almora Organic Node',
    village: 'Hawalbagh Valley',
    district: 'Almora',
    altitude: '1,640m',
    crops: ['Tomato', 'Wheat'],
    status: 'training',
    localSamples: 280,
    lastRoundContribution: 'Round 14 (+2.1 kB weights)',
  },
  {
    id: 4,
    name: 'Bhowali Fruit Belt Node',
    village: 'Niglat Orchard',
    district: 'Nainital',
    altitude: '1,720m',
    crops: ['Apple', 'Potato'],
    status: 'idle',
    localSamples: 265,
    lastRoundContribution: 'Round 13 (+2.1 kB weights)',
  },
  {
    id: 5,
    name: 'Joshimath Alpine Node',
    village: 'Sunil Terrace',
    district: 'Chamoli',
    altitude: '2,240m',
    crops: ['Potato', 'Barley'],
    status: 'idle',
    localSamples: 240,
    lastRoundContribution: 'Round 13 (+2.1 kB weights)',
  },
];

export const ACTIVE_OUTBREAK_ALERT: DashboardAlert = {
  id: 'alert-mukteshwar-blight-01',
  diseaseEn: 'Late Blight Outbreak Risk',
  diseaseHi: 'पछेती झुलसा का क्षेत्रीय प्रकोप',
  pathogen: 'Phytophthora infestans',
  cropEn: 'Potato & Tomato',
  cropHi: 'आलू व टमाटर',
  zone: 'Mukteshwar-Ramgarh Valley',
  district: 'Nainital',
  radiusKm: 12,
  detections: 18,
  severity: 'high',
  advisoryEn:
    '18 confirmed detections within a 12 km radius following cold mountain fog. Agronomists recommend immediate preventive 1% Bordeaux mixture spray on terrace crops.',
  advisoryHi:
    'घने कोहरे के बाद 12 किमी के दायरे में 18 पुष्ट मामले। कृषि विशेषज्ञों की सलाह: फसल को बचाने के लिए तुरंत 1% बोर्डो मिश्रण का छिड़काव करें।',
  date: 'Today, 08:30 IST',
};

export const RECENT_DASHBOARD_SCANS: DashboardScanItem[] = [
  {
    id: 'scan-01',
    cropEn: 'Wheat',
    cropHi: 'गेहूं',
    diseaseEn: 'Stripe Rust (Puccinia striiformis)',
    diseaseHi: 'पीला रतुआ (गेरुआ)',
    confidence: 0.94,
    severity: 'high',
    village: 'Gopeshwar',
    district: 'Chamoli',
    altitude: '1,850m',
    timestamp: '18 mins ago',
    confirmedBy: 'Dr. Rawat (KVK Chamoli)',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M26 4 C32 15 35 45 30 58 C28 58 24 45 22 4 Z" fill="%238FA84E"/><circle cx="28" cy="20" r="3" fill="%23C4582F"/><circle cx="27" cy="35" r="3" fill="%23C4582F"/></svg>`,
  },
  {
    id: 'scan-02',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseEn: 'Late Blight (Phytophthora infestans)',
    diseaseHi: 'पछेती झुलसा',
    confidence: 0.96,
    severity: 'high',
    village: 'Mukteshwar',
    district: 'Nainital',
    altitude: '2,170m',
    timestamp: '42 mins ago',
    confirmedBy: 'KVK Nainital',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 8 C45 15 50 35 44 50 C40 56 30 55 28 56 C26 55 16 56 12 50 C8 35 12 15 28 8 Z" fill="%23688C4B"/><circle cx="24" cy="26" r="6" fill="%233A2B1D"/></svg>`,
  },
  {
    id: 'scan-03',
    cropEn: 'Apple',
    cropHi: 'सेब',
    diseaseEn: 'Apple Scab (Venturia inaequalis)',
    diseaseHi: 'सेब का स्कैब',
    confidence: 0.89,
    severity: 'moderate',
    village: 'Ramgarh',
    district: 'Nainital',
    altitude: '1,720m',
    timestamp: '2 hours ago',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 6 C48 12 52 32 44 46 C36 56 32 54 30 57 C28 54 24 56 16 46 C8 32 12 12 28 6 Z" fill="%23587D3E"/><circle cx="22" cy="20" r="4" fill="%23242A1D"/><circle cx="34" cy="26" r="4" fill="%231E2417"/></svg>`,
  },
  {
    id: 'scan-04',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    diseaseEn: 'Healthy Leaf Specimen',
    diseaseHi: 'स्वस्थ पत्ती',
    confidence: 0.98,
    severity: 'low',
    village: 'Hawalbagh',
    district: 'Almora',
    altitude: '1,640m',
    timestamp: '3 hours ago',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 7 C44 11 48 29 42 44 C37 54 30 53 29 56 C28 53 21 54 16 44 C10 29 14 11 28 7 Z" fill="%234E8238"/><line x1="29" y1="7" x2="29" y2="56" stroke="%23305620" stroke-width="2"/></svg>`,
  },
  {
    id: 'scan-05',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    diseaseEn: 'Early Blight (Alternaria solani)',
    diseaseHi: 'अगेती झुलसा',
    confidence: 0.88,
    severity: 'moderate',
    village: 'Bhowali',
    district: 'Nainital',
    altitude: '1,700m',
    timestamp: '5 hours ago',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 7 C44 11 48 29 42 44 C37 54 30 53 29 56 C28 53 21 54 16 44 C10 29 14 11 28 7 Z" fill="%235A883B"/><circle cx="30" cy="25" r="5" fill="%235C4A33"/><circle cx="30" cy="25" r="7" stroke="%23B39045" fill="none" stroke-width="1.5"/></svg>`,
  },
  {
    id: 'scan-06',
    cropEn: 'Potato',
    cropHi: 'आलू',
    diseaseEn: 'Healthy Leaf Specimen',
    diseaseHi: 'स्वस्थ पत्ती',
    confidence: 0.97,
    severity: 'low',
    village: 'Sunil',
    district: 'Chamoli',
    altitude: '2,240m',
    timestamp: '7 hours ago',
    thumbnailSvg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="%23EFE9DC"/><path d="M30 8 C45 15 50 35 44 50 C40 56 30 55 28 56 C26 55 16 56 12 50 C8 35 12 15 28 8 Z" fill="%234A7E35"/><line x1="28" y1="8" x2="28" y2="56" stroke="%232D5220" stroke-width="2"/></svg>`,
  },
];

export const WEEKLY_TREND_DATA: WeeklyTrendPoint[] = [
  { day: 'Mon', dayHi: 'सोम', rust: 14, lateBlight: 12, appleScab: 8, earlyBlight: 6, healthy: 45 },
  { day: 'Tue', dayHi: 'मंगल', rust: 18, lateBlight: 15, appleScab: 9, earlyBlight: 7, healthy: 48 },
  { day: 'Wed', dayHi: 'बुध', rust: 22, lateBlight: 24, appleScab: 11, earlyBlight: 9, healthy: 42 },
  { day: 'Thu', dayHi: 'गुरु', rust: 19, lateBlight: 35, appleScab: 14, earlyBlight: 10, healthy: 38 },
  { day: 'Fri', dayHi: 'शुक्र', rust: 17, lateBlight: 42, appleScab: 15, earlyBlight: 8, healthy: 40 },
  { day: 'Sat', dayHi: 'शनि', rust: 20, lateBlight: 48, appleScab: 16, earlyBlight: 11, healthy: 44 },
  { day: 'Sun', dayHi: 'रवि', rust: 16, lateBlight: 52, appleScab: 12, earlyBlight: 9, healthy: 51 },
];
