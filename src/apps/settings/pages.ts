import type { IconName } from '../../components/Icon';

export type SettingsPage =
  | 'appearance' | 'wallpaper' | 'windows' | 'dock' | 'display'
  | 'sound' | 'notifications' | 'lock' | 'shortcuts' | 'about';

export const SETTINGS_PAGES: { id: SettingsPage; title: string; icon: IconName; keywords: string }[] = [
  { id: 'appearance', title: 'Appearance', icon: 'palette', keywords: 'theme style glass opaque animations motion accent color personalization reset' },
  { id: 'wallpaper', title: 'Wallpaper', icon: 'picture', keywords: 'background picture color fit fill' },
  { id: 'windows', title: 'Windows', icon: 'windows', keywords: 'frame border snap tiling' },
  { id: 'dock', title: 'Panel and dock', icon: 'dock', keywords: 'hide zoom taskbar pin apps quick launch' },
  { id: 'display', title: 'Display', icon: 'monitor', keywords: 'brightness night light power saving full screen' },
  { id: 'sound', title: 'Sound', icon: 'volume', keywords: 'volume mute audio' },
  { id: 'notifications', title: 'Notifications', icon: 'bell', keywords: 'do not disturb time notice test' },
  { id: 'lock', title: 'Lock screen', icon: 'lock', keywords: 'idle password' },
  { id: 'shortcuts', title: 'Keyboard and shortcuts', icon: 'keyboard', keywords: 'keys hotkey' },
  { id: 'about', title: 'About', icon: 'info', keywords: 'version license tools github system' },
];
