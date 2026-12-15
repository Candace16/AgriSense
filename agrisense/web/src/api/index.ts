import { getDataMode, useDataMode } from './mode';
import { mockApi } from './mockApi';
import { realApi } from './realApi';
import { type AgriSenseApi, type DataModeSelection } from './types';

export * from './types';
export * from './mode';
export * from './mockApi';
export * from './realApi';
export * from './queryClient';

/**
 * Returns the active API instance based on current data mode.
 */
export function getApi(mode?: DataModeSelection): AgriSenseApi {
  const selectedMode = mode || getDataMode();
  return selectedMode === 'demo' ? mockApi : realApi;
}

/**
 * React hook to get the currently selected API instance and observe mode switches.
 */
export function useApi(): AgriSenseApi {
  const [mode] = useDataMode();
  return mode === 'demo' ? mockApi : realApi;
}
