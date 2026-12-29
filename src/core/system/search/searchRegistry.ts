import type { SettingsPage } from '../../../apps/settings/pages';

export interface SettingEntry {
  id: string;
  title: string;
  description: string;
  icon: string;
  keywords: string[];
  page: SettingsPage;
}

export const SETTINGS_REGISTRY: SettingEntry[] = [
  { id: 'theme', title: 'Change Theme', description: 'Switch between desktop themes', icon: 'fa-palette', keywords: ['theme', 'dark mode', 'light mode', 'appearance', 'look'], page: 'appearance' },
  { id: 'accent', title: 'Accent Color', description: 'Customize the system accent color', icon: 'fa-palette', keywords: ['accent', 'color', 'highlight', 'brand'], page: 'appearance' },
  { id: 'glass', title: 'Glass', description: 'Transparent or opaque surfaces', icon: 'fa-palette', keywords: ['glass', 'transparency', 'blur', 'opaque'], page: 'appearance' },
  { id: 'animations', title: 'Animations', description: 'Turn animations on or off', icon: 'fa-palette', keywords: ['animation', 'motion', 'effects'], page: 'appearance' },
  { id: 'wallpaper', title: 'Change Wallpaper', description: 'Set your desktop wallpaper', icon: 'fa-image', keywords: ['wallpaper', 'background', 'desktop', 'wall paper'], page: 'wallpaper' },
  { id: 'windows', title: 'Window Frames', description: 'Frame size and auto-snap', icon: 'fa-tv', keywords: ['window', 'frame', 'border', 'snap', 'tiling'], page: 'windows' },
  { id: 'panel-dock', title: 'Panel and Dock', description: 'Hiding, zoom and pinned apps', icon: 'fa-tv', keywords: ['panel', 'dock', 'taskbar', 'hide', 'pin'], page: 'dock' },
  { id: 'display', title: 'Display', description: 'Brightness and night light', icon: 'fa-tv', keywords: ['brightness', 'night light', 'screen'], page: 'display' },
  { id: 'sound', title: 'Sound', description: 'Volume of all apps', icon: 'fa-music', keywords: ['volume', 'sound', 'audio', 'mute'], page: 'sound' },
  { id: 'notifications', title: 'Notifications', description: 'Do not disturb and how long notices show', icon: 'fa-bell', keywords: ['notification', 'do not disturb', 'notice'], page: 'notifications' },
  { id: 'lock', title: 'Lock Screen', description: 'Lock now or after a while', icon: 'fa-lock', keywords: ['lock', 'idle', 'screensaver'], page: 'lock' },
  { id: 'shortcuts', title: 'Keyboard Shortcuts', description: 'All shortcuts of the desktop', icon: 'fa-keyboard', keywords: ['keyboard', 'shortcut', 'keys', 'hotkey'], page: 'shortcuts' },
  { id: 'personalization', title: 'Personalization', description: 'Customize wallpaper and accent colors', icon: 'fa-palette', keywords: ['personalization', 'customize', 'appearance', 'settings'], page: 'appearance' },
  { id: 'system-settings', title: 'System Settings', description: 'System configuration and preferences', icon: 'fa-gear', keywords: ['settings', 'system', 'configuration', 'preferences'], page: 'appearance' },
  { id: 'about', title: 'About OnerOS', description: 'View system information', icon: 'fa-info-circle', keywords: ['about', 'version', 'info', 'system info'], page: 'about' },
];

export function searchSettings(query: string): SettingEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return SETTINGS_REGISTRY.filter(s =>
    s.title.toLowerCase().includes(q) ||
    s.description.toLowerCase().includes(q) ||
    s.keywords.some(k => k.includes(q))
  );
}
