/**
 * AgriSense TypeScript Entities & API Contract
 * Mirrors the FastAPI backend and provides typed mock boundaries.
 */

import type { LeafPrediction } from './prediction';

export type SeverityLevel = 'low' | 'moderate' | 'high';
export type PredictionState = 'confident' | 'uncertain' | 'healthy';
export type NodeStatus = 'online' | 'training' | 'idle' | 'offline';
export type DataMode = 'real' | 'synthetic' | 'simulated';

export interface TreatmentStep {
  stepNumber: number;
  name: string;
  dosage: string;
  timing: string;
  precautions: string;
}

export interface Disease {
  id: string;
  nameEn: string;
  nameHi: string;
  cropId: string;
  symptoms: {
    en: string;
    hi: string;
  };
  causes: {
    en: string;
    hi: string;
  };
  treatments: {
    organic: TreatmentStep[];
    chemical: TreatmentStep[];
  };
  precautions: {
    en: string;
    hi: string;
  };
  urgency: SeverityLevel;
}

export interface PredictionTop3Item {
  diseaseId: string;
  nameEn: string;
  nameHi: string;
  confidence: number;
}

export interface Prediction {
  id: string;
  cropId: string;
  diseaseId: string;
  top3: PredictionTop3Item[];
  confidence: number;
  severity: SeverityLevel;
  state: PredictionState;
  guidanceEn: string;
  guidanceHi: string;
  latencyMs: number;
  fieldId?: string;
  village?: string;
  location?: {
    lat: number;
    lon: number;
  };
  createdAt: string;
  confirmedBy?: string; // e.g. "agronomist-mukteshwar-1"
  userCorrection?: string;
}

export interface Node {
  id: number;
  name: string;
  village: string;
  district: string;
  status: NodeStatus;
  sampleCount: number; // Raw counts only - zero images shared
  lastSeen: string;
  roundContribution: number;
}

export interface Round {
  number: number;
  accuracy: number;
  loss: number;
  participants: number;
  startedAt: string;
  endedAt: string;
}

export interface Alert {
  id: string;
  diseaseId: string;
  diseaseNameEn: string;
  diseaseNameHi: string;
  cropNameEn: string;
  cropNameHi: string;
  zone: string;
  district: string;
  severity: SeverityLevel;
  detections: number;
  radiusKm: number;
  windowDays: number;
  createdAt: string;
  readAloudTextHi: string;
  readAloudTextEn: string;
}

export interface PerClassMetric {
  diseaseId: string;
  className: string;
  precision: number;
  recall: number;
  support: number;
}

export interface ModelMetrics {
  dataMode: DataMode;
  accuracy: number | null; // Null / dash if synthetic
  top3Accuracy: number | null;
  macroF1: number;
  perClass: PerClassMetric[];
  confusionMatrix: number[][];
  ece: number; // Expected Calibration Error
  falsePositiveRate: number;
  latency: {
    p50: number;
    p95: number;
    p99: number;
  };
  evaluatedAt: string;
}

export interface Crop {
  id: string;
  nameEn: string;
  nameHi: string;
  iconName: string;
}

export interface FieldScanRecord {
  id: string;
  fieldId: string;
  fieldName: string;
  date: string;
  crop: string;
  prediction: Prediction;
  treatmentApplied?: string;
  imageUrl: string;
}

export type DataModeSelection = 'real' | 'demo';

/**
 * Unified API interface implemented by both realApi and mockApi
 */
export interface AgriSenseApi {
  predictLeaf(
    image: Blob | File | string,
    crop?: string,
    lang?: string,
    specimenId?: string,
  ): Promise<LeafPrediction>;
  getNodes(): Promise<Node[]>;
  getAlerts(): Promise<Alert[]>;
  getModelHealth(): Promise<ModelMetrics>;
  getDashboardSummary(): Promise<{
    activeNodes: number;
    totalScans: number;
    zeroTransitBytes: number;
    activeAlerts: Alert[];
    recentScans: FieldScanRecord[];
    weeklyTrends: any[];
  }>;
  getHeatmapData(day?: number, crop?: string, disease?: string): Promise<any[]>;
  getFieldHistory(plotId?: string): Promise<FieldScanRecord[]>;
  getFLConsoleData(): Promise<{
    currentRound: number;
    convergenceHistory: any[];
    clusterNodes: any[];
    dirichletDistributions: any[];
  }>;
}

