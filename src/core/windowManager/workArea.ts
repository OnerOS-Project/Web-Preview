/**
 * Work area: the part of the screen that windows may cover.
 *
 * Everything that places a window (maximize, snap, cascade, clamping) uses
 * these numbers, so windows never end up below the panel or the dock.
 */

import { getStoredThemeId, getThemeById } from '../system/appearance';
import { getPreferences } from '../system/preferences/desktopPreferences';
import type { WindowBounds, WindowData, WindowLayoutMode } from './Window/window.types';

export type WorkArea = WindowBounds;

/** Sizes of oneros-panel, which gets lower on small screens. */
export const panelHeight = () => (window.innerWidth <= 800 ? 36 : 40);
export const dockHeight = () => (window.innerWidth <= 800 ? 44 : 50);
export const DOCK_GAP = 8;

const LEGACY_TASKBAR_HEIGHT = 52;
const MOBILE_WIDTH = 768;
/** Phones that lie on their side. The same numbers are in responsive.css. */
const MOBILE_HEIGHT = 480;
/** Space around snapped windows in the OnerOS DE layout. */
const SNAP_GAP = 8;
/** Part of a title bar that always stays reachable. */
const VISIBLE_EDGE = 80;

/** On phones every window fills the work area. */
export const isMobile = () => window.innerWidth <= MOBILE_WIDTH || window.innerHeight <= MOBILE_HEIGHT;

export function measureWorkArea(): WorkArea {
  const theme = getThemeById(getStoredThemeId());
  const prefs = getPreferences();
  let top = 0;
  let bottom: number;

  if (theme.showTopBar) {
    top = prefs.panelHiding === 'never' ? panelHeight() : 0;
    bottom = prefs.dockHiding === 'never' ? dockHeight() + DOCK_GAP : 0;
  } else {
    const taskbar = document.getElementById('os-taskbar');
    bottom = taskbar?.offsetHeight ? window.innerHeight - taskbar.offsetTop : LEGACY_TASKBAR_HEIGHT;
  }

  return { left: 0, top, width: window.innerWidth, height: Math.max(0, window.innerHeight - top - bottom) };
}

/** The place of a snapped or maximized window; null for a floating one. */
export function getSnapBounds(mode: WindowLayoutMode, area: WorkArea): WindowBounds | null {
  if (mode === 'maximized') return { ...area };

  const gap = getThemeById(getStoredThemeId()).showTopBar ? SNAP_GAP : 0;
  const left = area.left + gap;
  const top = area.top + gap;
  const height = area.height - 2 * gap;
  const halfW = (area.width - 3 * gap) / 2;
  const halfH = (area.height - 3 * gap) / 2;
  const right = left + halfW + gap;
  const lower = top + halfH + gap;

  switch (mode) {
    case 'left':
      return { left, top, width: halfW, height };
    case 'right':
      return { left: right, top, width: halfW, height };
    case 'left-quarter':
    case 'top-left':
      return { left, top, width: halfW, height: halfH };
    case 'right-quarter':
    case 'top-right':
      return { left: right, top, width: halfW, height: halfH };
    case 'bottom-left':
      return { left, top: lower, width: halfW, height: halfH };
    case 'bottom-right':
      return { left: right, top: lower, width: halfW, height: halfH };
    default:
      return null;
  }
}

/** Keep the title bar of a floating window where it can be reached. */
export function clampBounds(bounds: WindowBounds, area: WorkArea): WindowBounds {
  const width = Math.min(bounds.width, area.width);
  const height = Math.min(bounds.height, area.height);
  return {
    left: Math.min(Math.max(bounds.left, area.left + VISIBLE_EDGE - width), area.left + area.width - VISIBLE_EDGE),
    top: Math.min(Math.max(bounds.top, area.top), Math.max(area.top, area.top + area.height - 40)),
    width,
    height,
  };
}

/** Where a window is on the screen right now. */
export function getWindowRect(win: WindowData, area: WorkArea): WindowBounds {
  if (isMobile()) return { ...area };
  return getSnapBounds(win.layoutMode, area) ?? clampBounds(win.bounds, area);
}

export function centerBounds(size: { width: number; height: number }, area: WorkArea): WindowBounds {
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  return {
    left: area.left + (area.width - width) / 2,
    top: area.top + (area.height - height) / 2,
    width,
    height,
  };
}

const SNAP_EDGE = 8;

/** Snap target for a window that is dropped with the pointer at x, y. */
export function getSnapMode(x: number, y: number, area: WorkArea): WindowLayoutMode | null {
  const isLeft = x <= SNAP_EDGE;
  const isRight = x >= window.innerWidth - SNAP_EDGE;
  const corner = area.height / 5;
  if (isLeft || isRight) {
    if (y < area.top + corner) return isLeft ? 'top-left' : 'top-right';
    if (y > area.top + area.height - corner) return isLeft ? 'bottom-left' : 'bottom-right';
    return isLeft ? 'left' : 'right';
  }
  return y <= area.top + SNAP_EDGE ? 'maximized' : null;
}
