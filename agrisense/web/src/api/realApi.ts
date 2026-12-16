/**
 * AgriSense Real API Client
 * Connects frontend to the FastAPI backend via VITE_API_URL.
 * Implements the AgriSenseApi contract with timeout controls.
 */

import {
  type AgriSenseApi,
  type Node,
  type Alert,
  type SeverityLevel,
} from './types';
import { requestLeafPrediction } from './prediction';

const rawBaseUrl: string =
  (import.meta.env.VITE_API_URL as string) ||
  (import.meta.env.VITE_API_BASE_URL as string) ||
  'http://localhost:8000';

export const API_BASE_URL: string = rawBaseUrl.replace(/\/+$/, '');

/** Helper to derive ws:// or wss:// URL from the configured API_BASE_URL */
export function getWebSocketUrl(path: string): string {
  const cleanPath = path.replace(/^\/+/, '');
  if (!API_BASE_URL) return window.location.origin.replace(/^http/, 'ws') + '/' + cleanPath;
  if (API_BASE_URL.startsWith('https://')) {
    return `${API_BASE_URL.replace(/^https:\/\//, 'wss://')}/${cleanPath}`;
  }
  if (API_BASE_URL.startsWith('http://')) {
    return `${API_BASE_URL.replace(/^http:\/\//, 'ws://')}/${cleanPath}`;
  }
  if (API_BASE_URL.startsWith('ws://') || API_BASE_URL.startsWith('wss://')) {
    return `${API_BASE_URL}/${cleanPath}`;
  }
  return `ws://${API_BASE_URL}/${cleanPath}`;
}

const DEFAULT_TIMEOUT_MS = 8000;

/** Robust fetch wrapper with configurable AbortController timeout. */
async function fetchWithTimeout(
  resource: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(resource, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(id);
  }
}

export const realApi: AgriSenseApi = {
  predictLeaf(image, crop, lang) {
    return requestLeafPrediction(`${API_BASE_URL}/api/v1/predict`, image, crop, lang);
  },

  async getNodes(): Promise<Node[]> {
    const response = await fetchWithTimeout(`${API_BASE_URL}/api/v1/nodes`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    return data.map((item: any) => {
      let status: 'online' | 'training' | 'idle' | 'offline' = 'idle';
      if (item.status === 'training') status = 'training';
      else if (item.status === 'online') status = 'online';
      else if (item.status === 'offline') status = 'offline';

      return {
        id: item.node_id,
        name: item.name,
        village: item.region || 'Uttarakhand Cluster',
        district: item.region ? item.region.split(' ')[0] : 'Uttarakhand',
        status,
        sampleCount: item.local_samples_count,
        lastSeen: item.last_weight_update ? new Date(item.last_weight_update).toLocaleTimeString() : 'Recent',
        roundContribution: item.round_number || 1,
      };
    });
  },

  async getAlerts(): Promise<Alert[]> {
    const response = await fetchWithTimeout(`${API_BASE_URL}/api/v1/alerts`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    return data.map((item: any) => {
      const severity: SeverityLevel =
        item.severity?.toLowerCase() === 'high'
          ? 'high'
          : item.severity?.toLowerCase() === 'low'
          ? 'low'
          : 'moderate';

      return {
        id: item.alert_id,
        diseaseId: item.disease.toLowerCase().replace(/\s+/g, '-'),
        diseaseNameEn: item.disease,
        diseaseNameHi: item.disease,
        cropNameEn: item.crop,
        cropNameHi: item.crop,
        zone: item.village,
        district: item.village.split(' ')[0] || 'Uttarakhand',
        severity,
        detections: item.detections_count,
        radiusKm: item.cluster_radius_km,
        windowDays: 7,
        createdAt: item.timestamp,
        readAloudTextHi: item.message_hi,
        readAloudTextEn: item.message_en,
      };
    });
  },

  async getModelHealth() {
    throw new Error('Verified live model metrics are unavailable.');
  },

  async getDashboardSummary() {
    throw new Error('Live dashboard aggregates are unavailable.');
  },

  async getHeatmapData(day: number = 30, crop?: string, disease?: string) {
    const params = new URLSearchParams();
    params.append('days', String(day));
    if (crop && crop !== 'all') params.append('crop', crop);
    if (disease && disease !== 'all') params.append('disease', disease);

    const response = await fetchWithTimeout(`${API_BASE_URL}/api/v1/heatmap?${params.toString()}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    return (data.data_points || []).map((pt: any) => ({
      id: pt.id,
      lat: pt.lat,
      lon: pt.lon,
      village: pt.village,
      cropId: pt.crop.toLowerCase(),
      cropEn: pt.crop,
      diseaseId: pt.disease.toLowerCase().replace(/\s+/g, '-'),
      diseaseEn: pt.disease,
      severity: pt.severity,
      count: pt.count,
    }));
  },

  async getFieldHistory() {
    throw new Error('Live field history is unavailable.');
  },

  async getFLConsoleData() {
    throw new Error('Live federated training metrics are unavailable.');
  },

};

/** Creates a WebSocket connection for real-time detection push notifications. */
export function createDetectionsWebSocket(onMessage: (data: any) => void): WebSocket | null {
  const maxAttempts = 5;
  let attempt = 0;
  let ws: WebSocket | null = null;
  const connect = () => {
    try {
      const wsUrl = getWebSocketUrl('/api/v1/ws/detections');
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        console.log('WebSocket connection established');
        attempt = 0;
      };
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          onMessage(payload);
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e);
        }
      };
      ws.onerror = (e) => {
        console.warn('WebSocket error, will attempt reconnect', e);
      };
      ws.onclose = () => {
        if (attempt < maxAttempts) {
          const delay = Math.min(1000 * 2 ** attempt, 30000);
          setTimeout(() => {
            attempt++;
            connect();
          }, delay);
        } else {
          console.error('WebSocket reconnection attempts exhausted');
        }
      };
    } catch (err) {
      console.warn('WebSocket creation failed:', err);
    }
  };
  connect();
  return ws;
}

/** Subscribes to Server-Sent Events (SSE) for outbreak alerts. */
export function subscribeToEvents(onEvent: (data: any) => void): EventSource | null {
  const maxAttempts = 5;
  let attempt = 0;
  let es: EventSource | null = null;
  const connect = () => {
    try {
      const url = `${API_BASE_URL}/api/v1/stream/events`;
      es = new EventSource(url);
      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          onEvent(payload);
        } catch (e) {
          console.error('Failed to parse SSE event:', e);
        }
      };
      es.onerror = (e) => {
        console.warn('SSE connection error, attempting retry...', e);
        if (es) es.close();
        if (attempt < maxAttempts) {
          const delay = Math.min(1000 * 2 ** attempt, 30000);
          setTimeout(() => {
            attempt++;
            connect();
          }, delay);
        } else {
          console.error('SSE reconnection attempts exhausted');
        }
      };
    } catch (err) {
      console.warn('SSE subscription failed:', err);
    }
  };
  connect();
  return es;
}
