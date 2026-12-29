/**
 * Taskbar State Derivation
 *
 * Derives the buttons of the dock and of the taskbar from the windows and the
 * pinned apps. No duplicate state.
 */

import { getApp } from '../../../apps';
import type { WindowData } from '../../../windowManager/Window/window.types';

export interface TaskbarItem {
  key: string;
  appId: string;
  name: string;
  icon?: string;
  /** Empty for a pinned app that is not running. */
  windows: WindowData[];
  isFocused: boolean;
  isMinimized: boolean;
}

function createItem(key: string, appId: string, windows: WindowData[], focusedId?: string | null): TaskbarItem {
  const app = getApp(appId);
  return {
    key,
    appId,
    name: (windows.length === 1 && windows[0].title) || app?.name || windows[0]?.title || appId,
    icon: app?.icon ?? windows[0]?.icon,
    windows,
    isFocused: windows.some(w => w.id === focusedId),
    isMinimized: windows.length > 0 && windows.every(w => w.isMinimized),
  };
}

/** Apps the registry does not know have no appId; each of their windows is its own app. */
const appIdOf = (win: WindowData) => win.appId || win.id;

/**
 * Pinned apps first, then the other running apps.
 * `grouped` gives one button per app, as in OnerOS DE; otherwise every window
 * gets its own button, as on a classic taskbar.
 */
export function deriveTaskbarItems(
  allWindows: WindowData[],
  pinned: string[],
  focusedId: string | null | undefined,
  grouped: boolean
): TaskbarItem[] {
  const windows = allWindows.filter(w => !w.isClosing);

  if (!grouped) {
    const idle = pinned.filter(appId => !windows.some(w => w.appId === appId));
    return [
      ...idle.map(appId => createItem(appId, appId, [])),
      ...windows.map(w => createItem(w.id, appIdOf(w), [w], focusedId)),
    ];
  }

  const appIds = Array.from(new Set([...pinned, ...windows.map(appIdOf)]));
  return appIds.map(appId => createItem(appId, appId, windows.filter(w => appIdOf(w) === appId), focusedId));
}

/**
 * The window that a click on a dock button should show: the last used one, or
 * the one after it when the app already has the focus.
 */
export function getNextWindow(item: TaskbarItem, focusedId: string | null | undefined): WindowData | undefined {
  const at = item.windows.findIndex(w => w.id === focusedId);
  if (at >= 0) return item.windows[(at + 1) % item.windows.length];
  return [...item.windows].sort((a, b) =>
    Number(!!a.isMinimized) - Number(!!b.isMinimized) || (b.zIndex ?? 0) - (a.zIndex ?? 0))[0];
}
