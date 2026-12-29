import type { WindowData } from './Window/window.types';
import { getApp, isAppRegistered, getRegisteredAppIds } from '../apps';
import { centerBounds } from './workArea';
import type { WorkArea } from './workArea';

const CASCADE_STEP = 32;
const CASCADE_LENGTH = 6;

/**
 * Generate a unique window ID
 */
function generateWindowId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Create window data from an app ID
 * This is the bridge between the App Registry and WindowManager.
 * `index` is the number of windows that are open already: each new window is
 * placed a step away from the previous one instead of exactly on top of it.
 */
export function createWindowData(
  appId: string,
  area: WorkArea,
  index: number,
  workspace: number,
  args?: Record<string, unknown>
): WindowData {
  const manifest = getApp(appId);

  const place = (size: { width: number; height: number }) => {
    const bounds = centerBounds(size, area);
    const step = (index % CASCADE_LENGTH) * CASCADE_STEP;
    bounds.left = Math.min(bounds.left + step, area.left + area.width - bounds.width);
    bounds.top = Math.min(bounds.top + step, area.top + area.height - bounds.height);
    return bounds;
  };

  if (manifest) {
    const size = manifest.defaultSize || { width: 400, height: 500 };
    const maxW = area.width - 32;
    const maxH = area.height - 16;
    const fitted = {
      width: Math.min(Math.max(manifest.minSize?.width || 0, size.width), maxW),
      height: Math.min(Math.max(manifest.minSize?.height || 0, size.height), maxH),
    };

    return {
      id: generateWindowId(),
      title: manifest.name,
      size: fitted,
      bounds: place(fitted),
      layoutMode: 'floating',
      workspace,
      args,
      type: manifest.component ? 'internal-component' : undefined,
      component: manifest.component,
      src: manifest.src,
      appId: manifest.id,
      icon: manifest.icon,
      minSize: manifest.minSize,
      maxSize: manifest.maxSize,
      externalUrl: manifest.externalUrl,
    };
  }

  // Fallback: create a search window for unknown apps
  return {
    id: generateWindowId(),
    title: appId.charAt(0).toUpperCase() + appId.slice(1).toLowerCase(),
    size: { width: 400, height: 500 },
    bounds: place({ width: 400, height: 500 }),
    layoutMode: 'floating',
    workspace,
    src: `https://www.bing.com/search?q=${encodeURIComponent(appId)}`,
    externalUrl: `https://www.bing.com/search?q=${encodeURIComponent(appId)}`,
  };
}

/**
 * Get list of all registered app IDs
 */
export function getRegisteredApps(): string[] {
  return getRegisteredAppIds();
}

/**
 * Check if an app ID is registered
 */
export function isAppAvailable(appId: string): boolean {
  return isAppRegistered(appId);
}
