import { useSyncExternalStore } from 'react';
import { queryClient } from './queryClient';
import { type DataModeSelection } from './types';

const STORAGE_KEY = 'agrisense_data_mode';

// Initialize default mode:
// 1. Check VITE_USE_MOCKS env var override
// 2. Check localStorage
// 3. Default to "real"
function getInitialMode(): DataModeSelection {
  if (typeof window === 'undefined') return 'real';

  // Environment variable override
  const envMocks = import.meta.env.VITE_USE_MOCKS;
  if (envMocks === 'true' || envMocks === '1') {
    return 'demo';
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'demo' || stored === 'real') {
    return stored;
  }

  return 'real';
}

let currentMode: DataModeSelection = getInitialMode();
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function getDataMode(): DataModeSelection {
  return currentMode;
}

export function setDataMode(newMode: DataModeSelection): void {
  if (currentMode === newMode) return;

  currentMode = newMode;
  try {
    localStorage.setItem(STORAGE_KEY, newMode);
  } catch (err) {
    console.warn('Failed to save data mode to localStorage:', err);
  }

  // Clear entire TanStack Query cache on switch so data never crosses modes
  queryClient.clear();

  emitChange();
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/**
 * React hook using useSyncExternalStore to reactively observe and switch data modes
 */
export function useDataMode(): [DataModeSelection, (mode: DataModeSelection) => void] {
  const mode = useSyncExternalStore<DataModeSelection>(subscribe, getDataMode, () => 'real');
  return [mode, setDataMode];
}
