import type { PhotoTransform } from './template';

/**
 * Survives an accidental refresh mid-flow. Lives only in this tab's
 * sessionStorage — the photo never leaves the device and is gone when the tab closes.
 */
const KEY = 'devfest-warri-dp:session';
const MAX_EDGE = 1400;

export interface SavedSession {
  photo: string;
  transform: PhotoTransform;
  name: string;
}

export function saveSession(source: HTMLCanvasElement, transform: PhotoTransform, name: string): void {
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(source.width, source.height));
    const c = document.createElement('canvas');
    c.width = Math.round(source.width * scale);
    c.height = Math.round(source.height * scale);
    c.getContext('2d')?.drawImage(source, 0, 0, c.width, c.height);
    const data: SavedSession = { photo: c.toDataURL('image/jpeg', 0.85), transform, name };
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked (private mode) — refresh just won't restore.
  }
}

export function updateSession(patch: Partial<Omit<SavedSession, 'photo'>>): void {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return;
    sessionStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(raw), ...patch }));
  } catch {
    // ignore
  }
}

export function readSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
