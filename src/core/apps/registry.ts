import React from 'react';
import type { AppManifest, AppRegistryEntry } from './app.types';

// Eagerly loaded for critical system apps
import Personalization from '../../apps/personalization/personalization';
import Settings from '../../apps/settings/settings';
import Welcome from '../../apps/welcome/welcome';

// Lazy-loaded components for non-critical apps (code splitting)
const LazyDevZone = React.lazy(() => import('../../apps/devzone/devzone'));
const LazyLinuxMode = React.lazy(() => import('../../apps/linux-mode/linuxmode'));
const LazyMPlayer = React.lazy(() => import('../../apps/mplayer/mplayer'));
const LazyWinSync = React.lazy(() => import('../../apps/winsync/winsync'));
const LazyKDialer = React.lazy(() => import('../../apps/kdialer/kdialer'));
const LazyToolsApp = React.lazy(() => import('../../apps/tools/toolsapp'));

const APP_REGISTRY: Record<string, AppManifest> = {
  settings: {
    id: 'settings',
    name: 'Settings',
    description: 'System settings and configuration',
    category: 'system',
    isSystemApp: true,
    singleInstance: true,
    component: Settings,
    icon: 'fa-gear',
    defaultSize: { width: 980, height: 648 },
    minSize: { width: 360, height: 360 },
  },

  personalization: {
    id: 'personalization',
    name: 'Personalization',
    description: 'Customize wallpaper and accent colors',
    category: 'system',
    isSystemApp: true,
    singleInstance: true,
    component: Personalization,
    icon: 'fa-palette',
    defaultSize: { width: 980, height: 648 },
    minSize: { width: 360, height: 360 },
  },

  welcome: {
    id: 'welcome',
    name: 'Welcome',
    description: 'About this preview and what is new',
    category: 'system',
    isSystemApp: true,
    singleInstance: true,
    component: Welcome,
    icon: 'fa-info-circle',
    defaultSize: { width: 560, height: 600 },
    minSize: { width: 340, height: 320 },
  },

  google: {
    id: 'google',
    name: 'Google',
    description: 'Google search and services',
    category: 'internet',
    icon: 'fa-globe',
    defaultSize: { width: 400, height: 500 },
    src: 'https://next-gooogle.vercel.app/',
    externalUrl: 'https://next-gooogle.vercel.app/',
  },

  facebook: {
    id: 'facebook',
    name: 'Facebook',
    description: 'Social media platform',
    category: 'internet',
    icon: 'fa-facebook',
    defaultSize: { width: 400, height: 500 },
    src: 'https://clonedbook.vercel.app/',
    externalUrl: 'https://clonedbook.vercel.app/',
  },

  bing: {
    id: 'bing',
    name: 'Bing',
    description: 'Microsoft Bing search',
    category: 'internet',
    icon: 'fa-magnifying-glass',
    defaultSize: { width: 400, height: 500 },
    src: 'https://www.bing.com/?q=klubuntu+youtube',
    externalUrl: 'https://www.bing.com/?q=klubuntu+youtube',
  },

  revideeo: {
    id: 'revideeo',
    name: 'ReVideeo',
    description: 'Open source video editor',
    category: 'media',
    icon: 'fa-film',
    defaultSize: { width: 800, height: 600 },
    src: 'https://revideeo.app',
    externalUrl: 'https://revideeo.app',
  },

  reimaage: {
    id: 'reimaage',
    name: 'ReImaage',
    description: 'Open source image editor',
    category: 'media',
    icon: 'fa-image',
    defaultSize: { width: 800, height: 600 },
    src: 'https://reimaage-app.vercel.app/',
    externalUrl: 'https://reimaage-app.vercel.app/',
  },

  ivod: {
    id: 'ivod',
    name: 'iVOD',
    description: 'VOD & Live Broadcast iTVT',
    category: 'media',
    icon: 'fa-tv',
    defaultSize: { width: 800, height: 600 },
    src: 'https://vod.itvt.xyz',
    externalUrl: 'https://vod.itvt.xyz',
  },

  mplayer: {
    id: 'mplayer',
    name: 'MPlayer',
    description: 'Music player',
    category: 'media',
    component: LazyMPlayer,
    icon: 'fa-music',
    defaultSize: { width: 700, height: 600 },
    minSize: { width: 470, height: 685 },
  },

  linuxmode: {
    id: 'linuxmode',
    name: 'Linux Mode Terminal',
    description: 'Simulated Linux terminal',
    category: 'tools',
    component: LazyLinuxMode,
    icon: 'fa-terminal',
    defaultSize: { width: 700, height: 500 },
  },

  devzone: {
    id: 'devzone',
    name: 'DevZone',
    description: 'Developer tools and utilities',
    category: 'tools',
    component: LazyDevZone,
    icon: 'fa-code',
    defaultSize: { width: 800, height: 600 },
  },

  winsync: {
    id: 'winsync',
    name: 'WinSync',
    description: 'Windows synchronization tools',
    category: 'tools',
    component: LazyWinSync,
    icon: 'fa-rotate',
    defaultSize: { width: 800, height: 600 },
  },

  kdialer: {
    id: 'kdialer',
    name: 'KDialer',
    description: 'Phone dialer application',
    category: 'utilities',
    component: LazyKDialer,
    icon: 'fa-phone',
    defaultSize: { width: 450, height: 650 },
    minSize: { width: 445, height: 830 },
  },

  calculator: {
    id: 'calculator',
    name: 'Calculator',
    description: 'Online calculator',
    category: 'utilities',
    icon: 'fa-calculator',
    defaultSize: { width: 400, height: 500 },
    minSize: { width: 370, height: 634 },
    src: 'https://calculator-a.vercel.app/',
    externalUrl: 'https://calculator-a.vercel.app/',
  },

  toolsapp: {
    id: 'toolsapp',
    name: 'Tools',
    description: 'System tools collection',
    category: 'tools',
    component: LazyToolsApp,
    icon: 'fa-screwdriver-wrench',
    defaultSize: { width: 800, height: 650 },
  },
};

export function getApp(appId: string): AppManifest | undefined {
  return APP_REGISTRY[appId];
}

export function getAllApps(): AppManifest[] {
  return Object.values(APP_REGISTRY);
}

export function getAppsByCategory(category: AppManifest['category']): AppManifest[] {
  return Object.values(APP_REGISTRY).filter(app => app.category === category);
}

export function isAppRegistered(appId: string): boolean {
  return appId in APP_REGISTRY;
}

export function getRegisteredAppIds(): string[] {
  return Object.keys(APP_REGISTRY);
}

export function getSystemApps(): AppManifest[] {
  return Object.values(APP_REGISTRY).filter(app => app.isSystemApp);
}

export function getUserApps(): AppManifest[] {
  return Object.values(APP_REGISTRY).filter(app => !app.isSystemApp);
}

export function searchApps(query: string): AppManifest[] {
  const lowerQuery = query.toLowerCase();
  return Object.values(APP_REGISTRY).filter(
    app =>
      app.name.toLowerCase().includes(lowerQuery) ||
      app.description?.toLowerCase().includes(lowerQuery) ||
      app.id.toLowerCase().includes(lowerQuery)
  );
}

export function getRegistryEntries(): AppRegistryEntry[] {
  return Object.values(APP_REGISTRY).map(app => ({
    ...app,
    isRegistered: true,
  }));
}
