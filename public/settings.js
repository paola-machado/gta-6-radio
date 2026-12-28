const storageKey = 'gta-6-radio';

export function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return {};
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    console.warn('Settings could not be saved in this browser');
  }
}
