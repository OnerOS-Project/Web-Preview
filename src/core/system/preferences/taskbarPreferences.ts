/**
 * Taskbar Preferences
 *
 * Manages pinned application IDs for the Taskbar.
 * Stores only app IDs — all metadata comes from App Registry.
 */

import { useEffect, useState } from 'react';
import { isAppRegistered } from '../../apps';

const STORAGE_KEY = 'os_pinned_apps';
const PINS_CHANGED = 'os:pins_changed';

export const DEFAULT_PINNED_APPS: readonly string[] = [
  'google',
  'facebook',
  'bing',
  'linuxmode',
];

/**
 * Load pinned app IDs from localStorage.
 * Falls back to defaults if missing or invalid.
 */
export function loadPinnedApps(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_PINNED_APPS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...DEFAULT_PINNED_APPS];
    return validatePinnedApps(parsed);
  } catch {
    return [...DEFAULT_PINNED_APPS];
  }
}

/**
 * Save pinned app IDs to localStorage.
 */
export function savePinnedApps(appIds: string[]): void {
  const validated = validatePinnedApps(appIds);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
  window.dispatchEvent(new CustomEvent(PINS_CHANGED));
}

/** Pinned app IDs that follow every change. */
export function usePinnedApps(): string[] {
  const [pinned, setPinned] = useState(loadPinnedApps);
  useEffect(() => {
    const update = () => setPinned(loadPinnedApps());
    window.addEventListener(PINS_CHANGED, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(PINS_CHANGED, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  return pinned;
}

/**
 * Validate pinned app IDs:
 * - Remove unknown app IDs
 * - Remove duplicates (keep first occurrence)
 * - Preserve ordering
 */
export function validatePinnedApps(appIds: string[]): string[] {
  const seen = new Set<string>();
  const valid: string[] = [];

  for (const id of appIds) {
    if (isAppRegistered(id) && !seen.has(id)) {
      seen.add(id);
      valid.push(id);
    }
  }

  // An empty list is a choice: everything was unpinned.
  return valid;
}

/**
 * Pin an app to the taskbar.
 */
export function pinApp(appId: string): string[] {
  if (!isAppRegistered(appId)) return loadPinnedApps();
  const current = loadPinnedApps();
  if (current.includes(appId)) return current;
  const updated = [...current, appId];
  savePinnedApps(updated);
  return updated;
}

/**
 * Unpin an app from the taskbar.
 */
export function unpinApp(appId: string): string[] {
  const current = loadPinnedApps();
  const updated = current.filter(id => id !== appId);
  savePinnedApps(updated);
  return updated;
}

/**
 * Check if an app is pinned.
 */
export function isPinned(appId: string): boolean {
  return loadPinnedApps().includes(appId);
}
