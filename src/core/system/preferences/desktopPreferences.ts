/**
 * Desktop Preferences
 *
 * The settings that OnerOS DE keeps in `appearance.conf`, as far as they make
 * sense in a browser. Kept in localStorage; every change is applied at once.
 */

import { useEffect, useState } from 'react';

export type SurfaceStyle = 'opaque' | 'glass';
export type WindowFrames = 'large' | 'small' | 'none';
/** `overlap` hides a bar while a maximized window needs its place. */
export type BarHiding = 'never' | 'overlap';

export interface DesktopPreferences {
  style: SurfaceStyle;
  glass: number;
  frames: WindowFrames;
  animations: boolean;
  dockZoom: boolean;
  panelHiding: BarHiding;
  dockHiding: BarHiding;
  doNotDisturb: boolean;
  noticeTime: number;
  nightLight: boolean;
  powerSaving: boolean;
  volume: number;
  muted: boolean;
  brightness: number;
  /** Minutes without input, 0 for never. */
  lockAfter: number;
  /** Show the login screen when the desktop has loaded. */
  loginAtStart: boolean;
  /** Ask for the demo password on the login and lock screen. */
  askPassword: boolean;
  /** Open the welcome window after startup. */
  welcomeAtStart: boolean;
  quickLaunch: string[];
}

const STORAGE_KEY = 'os_desktop_preferences';
export const MAX_QUICK_LAUNCH = 5;

export const DEFAULT_PREFERENCES: DesktopPreferences = {
  style: 'glass',
  glass: 80,
  frames: 'large',
  animations: true,
  dockZoom: true,
  panelHiding: 'never',
  dockHiding: 'never',
  doNotDisturb: false,
  noticeTime: 6,
  nightLight: false,
  powerSaving: false,
  volume: 50,
  muted: false,
  brightness: 100,
  lockAfter: 0,
  loginAtStart: true,
  askPassword: false,
  welcomeAtStart: true,
  quickLaunch: ['google', 'linuxmode', 'mplayer'],
};

/** Keep only known keys whose value has the expected type. */
function sanitize(raw: any): DesktopPreferences {
  const result: any = { ...DEFAULT_PREFERENCES };
  if (raw && typeof raw === 'object') {
    for (const key of Object.keys(DEFAULT_PREFERENCES)) {
      const expected = (DEFAULT_PREFERENCES as any)[key];
      const value = raw[key];
      if (Array.isArray(expected) ? Array.isArray(value) : typeof value === typeof expected) {
        result[key] = value;
      }
    }
  }
  return result;
}

function load(): DesktopPreferences {
  try {
    return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

let current: DesktopPreferences = load();
const listeners = new Set<(prefs: DesktopPreferences) => void>();

export function getPreferences(): DesktopPreferences {
  return current;
}

/** Put the preferences that are pure styling on <body>, where the CSS reads them. */
export function applyPreferences(): void {
  const { style, glass, frames, animations, dockZoom, powerSaving } = current;
  const { classList, style: css } = document.body;
  const isGlass = style === 'glass' && !powerSaving;
  // The least opacity keeps secondary text at 4.5:1 above the lightest wallpaper.
  css.setProperty('--de-opacity', String(isGlass ? 1 - (glass / 100) * 0.28 : 1));
  classList.toggle('fv-opaque', !isGlass);
  classList.toggle('fv-no-motion', !animations || powerSaving);
  classList.toggle('fv-dock-zoom', dockZoom);
  (['large', 'small', 'none'] as WindowFrames[]).forEach(f => classList.toggle(`fv-frames-${f}`, frames === f));
}

export function setPreferences(changes: Partial<DesktopPreferences>): void {
  current = sanitize({ ...current, ...changes });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch { /* storage may be full or blocked; the change still applies now */ }
  applyPreferences();
  listeners.forEach(listener => listener(current));
}

export function resetPreferences(): void {
  setPreferences(DEFAULT_PREFERENCES);
}

export function usePreferences(): DesktopPreferences {
  const [prefs, setPrefs] = useState(current);
  useEffect(() => {
    listeners.add(setPrefs);
    setPrefs(current);
    return () => { listeners.delete(setPrefs); };
  }, []);
  return prefs;
}
