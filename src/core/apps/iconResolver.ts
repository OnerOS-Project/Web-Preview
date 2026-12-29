/**
 * Icon Resolver
 *
 * Single source of truth for resolving AppManifest icon strings
 * to FontAwesome IconProp objects. Used by Taskbar, AppSwitcher,
 * StartMenu, and any other surface that displays app icons.
 */

import type { IconProp } from '@fortawesome/fontawesome-svg-core';
import type { IconName } from '../../components/Icon/paths';
import {
  faGear, faPalette, faGlobe, faMagnifyingGlass,
  faCalculator, faMusic, faTerminal, faCode, faRotate,
  faPhone, faScrewdriverWrench, faWindowRestore,
  faStore, faFilm, faImage, faTv, faInfoCircle, faBell, faLock, faKeyboard,
} from '@fortawesome/free-solid-svg-icons';
import { faFacebook } from '@fortawesome/free-brands-svg-icons';

const ICON_MAP: Record<string, IconProp> = {
  'fa-gear': faGear,
  'fa-palette': faPalette,
  'fa-globe': faGlobe,
  'fa-facebook': faFacebook,
  'fa-magnifying-glass': faMagnifyingGlass,
  'fa-calculator': faCalculator,
  'fa-music': faMusic,
  'fa-terminal': faTerminal,
  'fa-code': faCode,
  'fa-rotate': faRotate,
  'fa-phone': faPhone,
  'fa-screwdriver-wrench': faScrewdriverWrench,
  'fa-store': faStore,
  'fa-film': faFilm,
  'fa-image': faImage,
  'fa-tv': faTv,
  'fa-info-circle': faInfoCircle,
  'fa-bell': faBell,
  'fa-lock': faLock,
  'fa-keyboard': faKeyboard,
};

const DEFAULT_ICON: IconProp = faWindowRestore;

/**
 * Resolve an icon string from AppManifest to a FontAwesome IconProp.
 * Returns a safe fallback if the icon string is not found.
 */
export function resolveAppIcon(iconString?: string | null): IconProp {
  if (!iconString) return DEFAULT_ICON;
  return ICON_MAP[iconString] || DEFAULT_ICON;
}

/**
 * Resolve an icon with a specific fallback.
 */
export function resolveAppIconWithFallback(
  iconString?: string | null,
  fallback: IconProp = DEFAULT_ICON
): IconProp {
  if (!iconString) return fallback;
  return ICON_MAP[iconString] || fallback;
}

/** The same icon strings as line icons of OnerOS DE. */
const LINE_ICON_MAP: Record<string, IconName> = {
  'fa-gear': 'settings',
  'fa-palette': 'palette',
  'fa-globe': 'web',
  'fa-facebook': 'users',
  'fa-magnifying-glass': 'search',
  'fa-calculator': 'table',
  'fa-music': 'music',
  'fa-terminal': 'terminal',
  'fa-code': 'code',
  'fa-rotate': 'switch',
  'fa-phone': 'phone',
  'fa-screwdriver-wrench': 'tool',
  'fa-store': 'briefcase',
  'fa-film': 'video',
  'fa-image': 'picture',
  'fa-tv': 'monitor',
  'fa-info-circle': 'info',
  'fa-bell': 'bell',
  'fa-lock': 'lock',
  'fa-keyboard': 'keyboard',
};

export function resolveLineIcon(iconString?: string | null): IconName {
  return (iconString && LINE_ICON_MAP[iconString]) || 'window';
}
