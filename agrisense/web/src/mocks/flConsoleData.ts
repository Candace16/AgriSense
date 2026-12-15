/**
 * Federated Learning Telemetry & Simulation Data
 * Based on Flower (flwr 1.6+) simulation runs in fl/simulate.py with MobileNetV2 (160px).
 */

export interface FLRoundData {
  round: number;
  fedAvgAccuracy: number;
  fedAvgLoss: number;
  fedProxAccuracy: number;
  fedProxLoss: number;
  centralizedBaseline: number;
}

export interface FLNodeDetail {
  id: number;
  name: string;
  location: string;
  altitude: string;
  hardware: string;
  sampleCount: number;
  contributionPct: number;
  localLoss: number;
  localAccuracy: number;
  bandwidthTransferred: string;
  status: 'training' | 'idle' | 'uploading' | 'synced';
}

export interface DirichletNodeDistribution {
  nodeName: string;
  wheat: number;
  potato: number;
  tomato: number;
  apple: number;
  millet: number;
}

export const FL_CONVERGENCE_HISTORY: FLRoundData[] = [
  { round: 1, fedAvgAccuracy: 52.4, fedAvgLoss: 1.88, fedProxAccuracy: 54.1, fedProxLoss: 1.82, centralizedBaseline: 93.4 },
  { round: 2, fedAvgAccuracy: 61.2, fedAvgLoss: 1.54, fedProxAccuracy: 63.5, fedProxLoss: 1.48, centralizedBaseline: 93.4 },
  { round: 3, fedAvgAccuracy: 68.7, fedAvgLoss: 1.28, fedProxAccuracy: 71.0, fedProxLoss: 1.21, centralizedBaseline: 93.4 },
  { round: 4, fedAvgAccuracy: 74.3, fedAvgLoss: 1.05, fedProxAccuracy: 76.8, fedProxLoss: 0.98, centralizedBaseline: 93.4 },
  { round: 5, fedAvgAccuracy: 78.9, fedAvgLoss: 0.88, fedProxAccuracy: 81.2, fedProxLoss: 0.81, centralizedBaseline: 93.4 },
  { round: 6, fedAvgAccuracy: 82.5, fedAvgLoss: 0.74, fedProxAccuracy: 84.6, fedProxLoss: 0.68, centralizedBaseline: 93.4 },
  { round: 7, fedAvgAccuracy: 85.1, fedAvgLoss: 0.63, fedProxAccuracy: 86.9, fedProxLoss: 0.58, centralizedBaseline: 93.4 },
  { round: 8, fedAvgAccuracy: 87.2, fedAvgLoss: 0.54, fedProxAccuracy: 88.7, fedProxLoss: 0.49, centralizedBaseline: 93.4 },
  { round: 9, fedAvgAccuracy: 88.8, fedAvgLoss: 0.47, fedProxAccuracy: 90.1, fedProxLoss: 0.42, centralizedBaseline: 93.4 },
  { round: 10, fedAvgAccuracy: 89.9, fedAvgLoss: 0.41, fedProxAccuracy: 91.0, fedProxLoss: 0.37, centralizedBaseline: 93.4 },
  { round: 11, fedAvgAccuracy: 90.6, fedAvgLoss: 0.36, fedProxAccuracy: 91.5, fedProxLoss: 0.33, centralizedBaseline: 93.4 },
  { round: 12, fedAvgAccuracy: 91.1, fedAvgLoss: 0.32, fedProxAccuracy: 91.8, fedProxLoss: 0.30, centralizedBaseline: 93.4 },
  { round: 13, fedAvgAccuracy: 91.4, fedAvgLoss: 0.30, fedProxAccuracy: 92.1, fedProxLoss: 0.28, centralizedBaseline: 93.4 },
  { round: 14, fedAvgAccuracy: 91.7, fedAvgLoss: 0.29, fedProxAccuracy: 92.3, fedProxLoss: 0.27, centralizedBaseline: 93.4 },
  { round: 15, fedAvgAccuracy: 91.8, fedAvgLoss: 0.28, fedProxAccuracy: 92.4, fedProxLoss: 0.26, centralizedBaseline: 93.4 },
];

export const FL_CLUSTER_NODES: FLNodeDetail[] = [
  {
    id: 1,
    name: 'Node 1: Mukteshwar',
    location: 'Mukteshwar KVK, Nainital',
    altitude: '2,170m',
    hardware: 'Raspberry Pi 4 (4GB RAM, Cortex-A72)',
    sampleCount: 340,
    contributionPct: 23.9,
    localLoss: 0.27,
    localAccuracy: 92.4,
    bandwidthTransferred: '2.1 kB / round',
    status: 'synced',
  },
  {
    id: 2,
    name: 'Node 2: Chamoli',
    location: 'Gopeshwar Slopes, Chamoli',
    altitude: '1,850m',
    hardware: 'Jetson Nano (4GB, Quad Cortex-A57)',
    sampleCount: 295,
    contributionPct: 20.8,
    localLoss: 0.29,
    localAccuracy: 91.6,
    bandwidthTransferred: '2.1 kB / round',
    status: 'synced',
  },
  {
    id: 3,
    name: 'Node 3: Almora',
    location: 'Hawalbagh Valley, Almora',
    altitude: '1,640m',
    hardware: 'Android Edge Gateway (Cortex-A53)',
    sampleCount: 280,
    contributionPct: 19.7,
    localLoss: 0.31,
    localAccuracy: 90.8,
    bandwidthTransferred: '2.1 kB / round',
    status: 'synced',
  },
  {
    id: 4,
    name: 'Node 4: Bhowali',
    location: 'Niglat Orchard, Nainital',
    altitude: '1,720m',
    hardware: 'Raspberry Pi 4 (2GB RAM)',
    sampleCount: 265,
    contributionPct: 18.7,
    localLoss: 0.28,
    localAccuracy: 92.1,
    bandwidthTransferred: '2.1 kB / round',
    status: 'synced',
  },
  {
    id: 5,
    name: 'Node 5: Joshimath',
    location: 'Sunil Ridge, Chamoli',
    altitude: '2,240m',
    hardware: 'Solar Edge Micro-PC (Cortex-A53)',
    sampleCount: 240,
    contributionPct: 16.9,
    localLoss: 0.32,
    localAccuracy: 90.5,
    bandwidthTransferred: '2.1 kB / round',
    status: 'synced',
  },
];

export const DIRICHLET_DISTRIBUTIONS: DirichletNodeDistribution[] = [
  { nodeName: 'Mukteshwar', potato: 58, apple: 26, tomato: 10, wheat: 4, millet: 2 },
  { nodeName: 'Chamoli', wheat: 54, millet: 28, potato: 12, tomato: 4, apple: 2 },
  { nodeName: 'Almora', tomato: 48, wheat: 32, potato: 12, apple: 4, millet: 4 },
  { nodeName: 'Bhowali', apple: 52, potato: 30, tomato: 10, wheat: 5, millet: 3 },
  { nodeName: 'Joshimath', potato: 50, wheat: 30, millet: 14, apple: 4, tomato: 2 },
];
