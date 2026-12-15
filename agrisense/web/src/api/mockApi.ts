/**
 * Mock API Implementation for Demo Mode
 * Zero network calls. Purely in-memory execution for guaranteed offline reliability.
 */

import {
  type AgriSenseApi,
  type Node,
  type Alert,
  type ModelMetrics,
  type FieldScanRecord,
} from './types';
import { getDemoPrediction } from './demoPrediction';
import {
  PILOT_NODES,
  ACTIVE_OUTBREAK_ALERT,
  WEEKLY_TREND_DATA,
} from '../mocks/dashboardData';
import { UTTARAKHAND_HOTSPOTS } from '../mocks/heatmapData';
import { FIELD_HISTORY_ENTRIES } from '../mocks/fieldHistoryData';
import {
  FL_CONVERGENCE_HISTORY,
  FL_CLUSTER_NODES,
  DIRICHLET_DISTRIBUTIONS,
} from '../mocks/flConsoleData';
import { EVALUATION_SUMMARY, CONFUSION_MATRIX_DATA } from '../mocks/modelHealthData';

export const mockApi: AgriSenseApi = {
  predictLeaf: getDemoPrediction,

  async getNodes(): Promise<Node[]> {
    return PILOT_NODES.map((n) => ({
      id: n.id,
      name: n.name,
      village: n.village,
      district: n.district,
      status: n.status === 'training' ? 'training' : 'idle',
      sampleCount: n.localSamples,
      lastSeen: '2 mins ago',
      roundContribution: 2.1,
    }));
  },

  async getAlerts(): Promise<Alert[]> {
    const a = ACTIVE_OUTBREAK_ALERT;
    return [
      {
        id: a.id,
        diseaseId: 'late-blight',
        diseaseNameEn: a.diseaseEn,
        diseaseNameHi: a.diseaseHi,
        cropNameEn: a.cropEn,
        cropNameHi: a.cropHi,
        zone: a.zone,
        district: a.district,
        severity: a.severity,
        detections: a.detections,
        radiusKm: a.radiusKm,
        windowDays: 7,
        createdAt: a.date,
        readAloudTextEn: a.advisoryEn,
        readAloudTextHi: a.advisoryHi,
      },
    ];
  },

  async getModelHealth(): Promise<ModelMetrics> {
    const { plantVillage, latency } = EVALUATION_SUMMARY;
    return {
      dataMode: 'simulated',
      accuracy: plantVillage.accuracy,
      top3Accuracy: plantVillage.top3Accuracy,
      macroF1: plantVillage.macroF1,
      perClass: [
        { diseaseId: 'wheat-rust', className: 'Wheat Stripe Rust', precision: 0.94, recall: 0.93, support: 260 },
        { diseaseId: 'potato-late-blight', className: 'Potato Late Blight', precision: 0.93, recall: 0.93, support: 280 },
        { diseaseId: 'apple-scab', className: 'Apple Scab', precision: 0.94, recall: 0.94, support: 220 },
      ],
      confusionMatrix: CONFUSION_MATRIX_DATA,
      ece: plantVillage.ece,
      falsePositiveRate: plantVillage.falsePositiveRate,
      latency: {
        p50: latency.p50,
        p95: latency.p95,
        p99: latency.p99,
      },
      evaluatedAt: new Date().toISOString(),
    };
  },

  async getDashboardSummary() {
    return {
      activeNodes: 5,
      totalScans: 1420,
      zeroTransitBytes: 0,
      activeAlerts: await this.getAlerts(),
      recentScans: (await this.getFieldHistory()).slice(0, 5),
      weeklyTrends: WEEKLY_TREND_DATA,
    };
  },

  async getHeatmapData(_day: number = 20, crop?: string, disease?: string) {
    let list = UTTARAKHAND_HOTSPOTS;
    if (crop && crop !== 'all') {
      list = list.filter((h) => h.cropId === crop);
    }
    if (disease && disease !== 'all') {
      list = list.filter((h) => h.diseaseId === disease);
    }
    return list;
  },

  async getFieldHistory(plotId?: string): Promise<FieldScanRecord[]> {
    let entries = FIELD_HISTORY_ENTRIES;
    if (plotId && plotId !== 'all') {
      entries = entries.filter((e) => e.plotId === plotId);
    }

    return entries.map((e) => ({
      id: e.id,
      fieldId: e.plotId,
      fieldName: e.plotName,
      date: e.date,
      crop: e.cropEn,
      prediction: {
        id: `pred-${e.id}`,
        cropId: e.cropEn.toLowerCase(),
        diseaseId: e.diseaseEn.toLowerCase(),
        top3: [],
        confidence: e.confidence,
        severity: e.severity,
        state: e.status === 'healthy' ? 'healthy' : 'confident',
        guidanceEn: e.treatmentPrescribed,
        guidanceHi: e.treatmentPrescribed,
        latencyMs: 180,
        createdAt: e.date,
        confirmedBy: e.agronomistSignOff,
      },
      treatmentApplied: e.treatmentApplied,
      imageUrl: e.thumbnailSvg,
    }));
  },

  async getFLConsoleData() {
    return {
      currentRound: 15,
      convergenceHistory: FL_CONVERGENCE_HISTORY,
      clusterNodes: FL_CLUSTER_NODES,
      dirichletDistributions: DIRICHLET_DISTRIBUTIONS,
    };
  },
};
