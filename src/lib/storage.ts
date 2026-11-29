import { normalize } from './normalize';
import { MODES, type Settings } from './types';

const KEY = 'simulador-r10:v1';

export function loadSettings(): Settings | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Settings> | null;
    if (!data || (data.lensId !== 'kit' && data.lensId !== 'tele')) return null;
    if (typeof data.mode !== 'string' || !(MODES as readonly string[]).includes(data.mode)) return null;
    return normalize(data as Settings);
  } catch {
    return null;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const payload: Settings = {
      ...settings,
      distance: settings.distance != null && Number.isFinite(settings.distance) ? settings.distance : null,
    };
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* private mode or a full disk: the tool still works for this visit */
  }
}
