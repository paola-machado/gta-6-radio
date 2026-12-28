import type { Version } from './versions.ts';

const storageKey = 'gta-6-radio';

interface Settings {
  stationId: string;
  volume: number;
  version: Version;
}

type SavedSettings = Partial<Record<keyof Settings, unknown>>;

export function loadSettings(): SavedSettings {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? {};
  } catch {
    return {};
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    console.warn('Settings could not be saved in this browser');
  }
}
