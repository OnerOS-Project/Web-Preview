/**
 * Appearance Service
 *
 * Single entry point for all appearance operations:
 * - Theme selection and application
 * - Accent color management
 * - Wallpaper management
 * - Persistence (localStorage)
 * - Boot restoration
 *
 * This replaces the scattered theme logic in Personalization,
 * Taskbar, and Linux Mode.
 */

import { STORAGE_KEYS } from '../../../constants';
import {
  ALL_BODY_CLASSES,
  DEFAULT_THEME_ID,
  getThemeById,
  validateThemeId,
  getNextThemeId,
} from './themeRegistry';
import {
  applyAccentColor as setAccentCSS,
  clearInlineAccentStyles,
  resetAccentColor,
  restoreAccentColor,
  removeInjectedAccentStyle,
} from './accent';
import { updateFavicon } from './favicon';
import { applyPreferences, resetPreferences } from '../preferences/desktopPreferences';

// ===== Theme Application =====

/**
 * Apply a theme to the DOM.
 * Handles body classes and cursor; the Taskbar renders its own theme class,
 * because React would drop classes that are added behind its back.
 * Does NOT persist — caller is responsible for persistence.
 */
export function applyThemeToDOM(themeId: number): void {
  const body = document.body;

  const theme = getThemeById(themeId);

  // Remove all known theme classes
  ALL_BODY_CLASSES.forEach(cls => body.classList.remove(cls));

  // Apply new theme classes
  if (theme.bodyClass) body.classList.add(theme.bodyClass);

  // Apply cursor
  body.style.cursor = theme.cursor ?? 'default';
}

/**
 * Set the active theme. Applies to DOM, persists, and sets accent color.
 */
export function setTheme(themeId: number): number {
  const validId = validateThemeId(themeId);
  
  // Apply DOM changes synchronously
  applyThemeToDOM(validId);
  
  // Auto-set accent color to theme default (if theme supports it)
  const theme = getThemeById(validId);
  if (theme.supportsAccentColors) {
    setAccentCSS(theme.accentColor);
  } else {
    // Clear inline accent overrides so theme CSS variables take effect
    clearInlineAccentStyles();
    updateFavicon(theme.accentColor);
  }

  localStorage.setItem(STORAGE_KEYS.THEME, String(validId));

  // Notify listeners (e.g., DesktopRuntime) of theme change
  window.dispatchEvent(new CustomEvent('fv:theme-changed', { detail: { themeId: validId } }));

  return validId;
}

/**
 * Get the currently stored theme ID (from localStorage).
 */
export function getStoredThemeId(): number {
  const raw = localStorage.getItem(STORAGE_KEYS.THEME);
  if (raw === null) return DEFAULT_THEME_ID;
  return validateThemeId(parseInt(raw, 10));
}

/**
 * Get the next theme ID for cycling.
 */
export function cycleTheme(current: number): number {
  return getNextThemeId(current);
}

// ===== Wallpaper =====

/** Pictures of OnerOS DE, and the former picture of the Web Preview. */
export const WALLPAPERS = [
  { id: 'default', name: 'Lake sunset', image: '/img/wallpapers/lake-sunset.png', thumbnail: '/img/wallpapers/thumbnails/lake-sunset.png' },
  { id: 'aurora', name: 'Aurora', image: '/img/wallpapers/aurora.png', thumbnail: '/img/wallpapers/thumbnails/aurora.png' },
  { id: 'misty-forest', name: 'Misty forest', image: '/img/wallpapers/misty-forest.png', thumbnail: '/img/wallpapers/thumbnails/misty-forest.png' },
  { id: 'dunes', name: 'Dunes', image: '/img/wallpapers/dunes.png', thumbnail: '/img/wallpapers/thumbnails/dunes.png' },
  { id: 'hills', name: 'Hills', image: '/img/wallpapers/hills.png', thumbnail: '/img/wallpapers/thumbnails/hills.png' },
  { id: 'classic', name: 'Classic', image: '/img/Wallpaper.webp', thumbnail: '/img/Wallpaper.webp' },
] as const;

/** `color`, or the id of a picture in WALLPAPERS. */
export type WallpaperType = typeof WALLPAPERS[number]['id'] | 'color';
export type WallpaperFit = 'fill' | 'fit';

export const DEFAULT_WALLPAPER_COLOR = '#1a5743';

export function isWallpaperType(value: string | null): value is WallpaperType {
  return value === 'color' || WALLPAPERS.some(w => w.id === value);
}

export function getStoredWallpaper(): { type: WallpaperType; color: string; fit: WallpaperFit } {
  const type = localStorage.getItem(STORAGE_KEYS.WALLPAPER_TYPE);
  return {
    type: isWallpaperType(type) ? type : 'default',
    color: localStorage.getItem(STORAGE_KEYS.WALLPAPER_COLOR) || DEFAULT_WALLPAPER_COLOR,
    fit: localStorage.getItem(STORAGE_KEYS.WALLPAPER_FIT) === 'fit' ? 'fit' : 'fill',
  };
}

/**
 * Apply wallpaper to the desktop. The lock screen shows the same picture, so
 * it is kept in CSS variables on <body>.
 */
export function applyWallpaper(type: WallpaperType, color?: string, fit: WallpaperFit = getStoredWallpaper().fit): void {
  const css = document.body.style;
  const picture = WALLPAPERS.find(w => w.id === type);
  css.setProperty('--wallpaper-image', picture ? `url("${process.env.PUBLIC_URL || ''}${picture.image}")` : 'none');
  css.setProperty('--wallpaper-color', type === 'color' && color ? color : '#181818');
  css.setProperty('--wallpaper-size', fit === 'fit' ? 'contain' : 'cover');
}

/**
 * Persist wallpaper settings.
 */
export function persistWallpaper(type: WallpaperType, color?: string, fit?: WallpaperFit): void {
  localStorage.setItem(STORAGE_KEYS.WALLPAPER_TYPE, type);
  if (color) localStorage.setItem(STORAGE_KEYS.WALLPAPER_COLOR, color);
  if (fit) localStorage.setItem(STORAGE_KEYS.WALLPAPER_FIT, fit);
}

/**
 * Restore wallpaper from localStorage.
 */
export function restoreWallpaper(): void {
  const { type, color, fit } = getStoredWallpaper();
  applyWallpaper(type, color, fit);
}

// ===== Full Reset =====

/**
 * Reset all appearance to defaults.
 */
export function resetAppearance(): void {
  // Reset accent first: setTheme stores the accent of the theme
  resetAccentColor();
  setTheme(DEFAULT_THEME_ID);

  // Reset wallpaper
  localStorage.removeItem(STORAGE_KEYS.WALLPAPER_TYPE);
  localStorage.removeItem(STORAGE_KEYS.WALLPAPER_COLOR);
  localStorage.removeItem(STORAGE_KEYS.WALLPAPER_FIT);
  applyWallpaper('default');
  resetPreferences();

  // Clean up any injected style elements
  removeInjectedAccentStyle();

  // Reset menu squares (legacy compatibility)
  const menuSquares = document.querySelectorAll('.menu-square');
  menuSquares.forEach(sq => {
    (sq as HTMLElement).style.removeProperty('background-color');
  });
}

// ===== Boot Restoration =====

/**
 * Restore all appearance settings from localStorage.
 * Called once during boot (Taskbar mount).
 *
 * Returns the restored theme ID.
 */
export function restoreAppearance(): number {
  // Restore theme
  const themeId = getStoredThemeId();
  applyThemeToDOM(themeId);

  // Restore accent color only if theme supports it
  const theme = getThemeById(themeId);
  updateFavicon(theme.accentColor);
  if (theme.supportsAccentColors) {
    restoreAccentColor();
  } else {
    clearInlineAccentStyles();
    removeInjectedAccentStyle();
  }

  applyPreferences();

  // Restore wallpaper
  restoreWallpaper();

  return themeId;
}

// ===== Re-exports for convenience =====
export { applyAccentColor, getCurrentAccentColor } from './accent';
export { getThemeById, THEMES } from './themeRegistry';
