import { API_BASE_URL } from './realApi';

export type Role = 'farmer' | 'agronomist' | 'researcher';
export type User = { id: string; email: string; name: string; role: Role; focus: string };
export type EntryKind = 'note' | 'real_scan' | 'demo_scan' | 'correction';
export type Entry = { key: string; kind: EntryKind; text: string; created_at: string };

export class AccountError extends Error {
  readonly status: number;
  constructor(code: string, status: number) { super(code); this.status = status; }
}

export async function accountRequest<T>(path: string, body?: object, owner?: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (owner) headers['X-CropDet-Account'] = owner;
  if (body) Object.assign(headers, { 'Content-Type': 'application/json', 'X-CropDet-Request': '1' });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response: Response;
  try {
    response = await fetch(API_BASE_URL + '/api/v1/account/' + path, {
      credentials: 'include', cache: 'no-store', headers,
      method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    if ((response.status === 401 && owner) || data?.detail === 'account_changed') {
      window.dispatchEvent(new Event('cropdet-session-change'));
    }
    throw new AccountError(typeof data?.detail === 'string' ? data.detail : 'invalid_form', response.status);
  }
  return response.json();
}

export function saveEntry(user: User, key: string, kind: EntryKind, text: string) {
  return accountRequest('entries', { key, kind, text }, user.id);
}

// getRandomValues is available on local-network HTTP previews as well as HTTPS.
export function newEntryId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
