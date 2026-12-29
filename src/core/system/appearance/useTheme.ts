import { useEffect, useState } from 'react';
import { getStoredThemeId } from './appearance';
import { getThemeById } from './themeRegistry';
import type { ThemeEntry } from './themeRegistry';

/** The active theme; follows changes from Settings, the terminal and other tabs. */
export function useTheme(): ThemeEntry {
  const [themeId, setThemeId] = useState(getStoredThemeId);

  useEffect(() => {
    const update = () => setThemeId(getStoredThemeId());
    update();
    window.addEventListener('fv:theme-changed', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('fv:theme-changed', update);
      window.removeEventListener('storage', update);
    };
  }, []);

  return getThemeById(themeId);
}
