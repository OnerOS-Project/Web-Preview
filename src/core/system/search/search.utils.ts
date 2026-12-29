import { getAllApps } from '../../apps';
import { searchSettings } from './searchRegistry';
import type { SearchResult } from './search.types';

type OpenWindow = (id: string, args?: Record<string, unknown>) => void;

export function searchSystem(query: string, openWindow: OpenWindow): SearchResult[] {
  if (!query.trim()) return [];
  const q = query.trim().toLowerCase();

  const appResults = getAllApps()
    .filter(app =>
      app.name.toLowerCase().includes(q) ||
      app.description?.toLowerCase().includes(q) ||
      app.id.toLowerCase().includes(q) ||
      app.category?.toLowerCase().includes(q)
    )
    .map(app => ({
      id: app.id,
      type: 'app' as const,
      title: app.name,
      subtitle: app.description,
      icon: app.icon,
      path: ['Applications', app.name],
      action: () => openWindow(app.id),
    }));

  const settingResults = searchSettings(query).map(s => ({
    id: s.id,
    type: 'setting' as const,
    title: s.title,
    subtitle: s.description,
    icon: s.icon,
    path: ['Settings', s.title],
    action: () => openWindow('settings', { page: s.page }),
  }));

  return [...appResults, ...settingResults];
}
