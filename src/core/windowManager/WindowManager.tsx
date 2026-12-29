import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import type { WindowBounds, WindowData, WindowLayoutMode } from './Window/window.types';
import type { WindowManagerProps } from './windowManager.types';
import { createWindowData } from './windowManager.utils';
import { centerBounds, getWindowRect, measureWorkArea } from './workArea';
import { getApp } from '../apps';
import { useTheme } from '../system/appearance/useTheme';
import { usePreferences } from '../system/preferences/desktopPreferences';
import Window from './Window/Window';

export const WORKSPACE_COUNT = 4;
const CLOSE_ANIMATION_MS = 120;

interface State {
  windows: WindowData[];
  focusedId: string | null;
  workspace: number;
  /** Windows that "show desktop" minimized, so that it can bring them back. */
  hiddenByDesktop: string[];
}

const INITIAL_STATE: State = { windows: [], focusedId: null, workspace: 1, hiddenByDesktop: [] };

const patch = (state: State, id: string, changes: Partial<WindowData>): State => ({
  ...state,
  windows: state.windows.map(w => (w.id === id ? { ...w, ...changes } : w)),
});

/** Give the focus to a window and put it on top of the others. */
function focus(state: State, id: string | null): State {
  const top = Math.max(0, ...state.windows.map(w => w.zIndex ?? 0));
  if (!id) return { ...state, focusedId: null };
  const win = state.windows.find(w => w.id === id);
  if (!win || win.isClosing) return state;
  if (state.focusedId === id && win.zIndex === top) return state;
  return { ...patch(state, id, { zIndex: top + 1 }), focusedId: id };
}

/** After a window went away, the one below it gets the focus. */
function focusNext(state: State, workspace: number | null): State {
  const next = state.windows
    .filter(w => !w.isClosing && !w.isMinimized && (workspace === null || w.workspace === workspace))
    .sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))[0];
  return { ...state, focusedId: next?.id ?? null };
}

const WindowManager: React.FC<WindowManagerProps> = ({ children }) => {
  const [state, setState] = useState<State>(INITIAL_STATE);
  const [workArea, setWorkArea] = useState(measureWorkArea);
  const theme = useTheme();
  const prefs = usePreferences();
  // Without the panel there is no way to switch workspaces, so all windows show.
  const hasWorkspaces = theme.showTopBar;

  const latest = useRef({ state, workArea, hasWorkspaces });
  latest.current = { state, workArea, hasWorkspaces };

  /** Workspace to look for windows in; null for all of them. */
  const scope = (s: State) => (latest.current.hasWorkspaces ? s.workspace : null);

  useEffect(() => {
    const update = () => setWorkArea(measureWorkArea());
    // The taskbar of another theme has its height only after it was painted.
    const frame = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
    };
  }, [theme.id, prefs.panelHiding, prefs.dockHiding]);

  const focusWindow = useCallback((id: string) => {
    setState(s => {
      const win = s.windows.find(w => w.id === id);
      if (!win) return s;
      const next = win.isMinimized ? patch(s, id, { isMinimized: false }) : s;
      return focus(next.workspace === win.workspace ? next : { ...next, workspace: win.workspace }, id);
    });
  }, []);

  const openWindow = useCallback((appName: string, args?: Record<string, unknown>) => {
    const { state: now, workArea: area } = latest.current;
    if (getApp(appName)?.singleInstance) {
      const existing = now.windows.find(w => w.appId === appName && !w.isClosing);
      if (existing) {
        if (args) setState(s => patch(s, existing.id, { args }));
        focusWindow(existing.id);
        return;
      }
    }
    const created = createWindowData(appName, area, now.windows.length, now.workspace, args);
    setState(s => focus({ ...s, windows: [...s.windows, { ...created, workspace: s.workspace }] }, created.id));
  }, [focusWindow]);

  const closeWindow = useCallback((id: string) => {
    setState(s => {
      const next = patch(s, id, { isClosing: true });
      return s.focusedId === id ? focusNext(next, scope(next)) : next;
    });
    setTimeout(() => {
      setState(s => ({ ...s, windows: s.windows.filter(w => w.id !== id) }));
    }, CLOSE_ANIMATION_MS);
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setState(s => {
      const next = patch(s, id, { isMinimized: true });
      return s.focusedId === id ? focusNext(next, scope(next)) : next;
    });
  }, []);

  const updateWindow = useCallback((id: string, updates: Partial<WindowData>) => {
    setState(s => patch(s, id, updates));
  }, []);

  const placeWindow = useCallback((id: string, bounds: WindowBounds) => {
    setState(s => patch(s, id, { bounds, layoutMode: 'floating' }));
  }, []);

  const snapWindow = useCallback((id: string, mode: WindowLayoutMode) => {
    setState(s => patch(s, id, { layoutMode: mode }));
    focusWindow(id);
  }, [focusWindow]);

  const toggleMaximize = useCallback((id: string) => {
    const win = latest.current.state.windows.find(w => w.id === id);
    if (win) snapWindow(id, win.layoutMode === 'maximized' ? 'floating' : 'maximized');
  }, [snapWindow]);

  const centerWindow = useCallback((id: string) => {
    const { state: now, workArea: area } = latest.current;
    const win = now.windows.find(w => w.id === id);
    if (!win) return;
    placeWindow(id, centerBounds(win.bounds, area));
    focusWindow(id);
  }, [placeWindow, focusWindow]);

  const setWorkspace = useCallback((workspace: number) => {
    setState(s => (s.workspace === workspace
      ? s
      : focusNext({ ...s, workspace, hiddenByDesktop: [] }, workspace)));
  }, []);

  const moveToWorkspace = useCallback((id: string, workspace: number) => {
    setState(s => {
      const next = patch(s, id, { workspace });
      return s.focusedId === id && workspace !== s.workspace ? focusNext(next, s.workspace) : next;
    });
  }, []);

  const toggleDesktop = useCallback(() => {
    setState(s => {
      const inScope = scope(s);
      const visible = s.windows.filter(w =>
        !w.isMinimized && !w.isClosing && (inScope === null || w.workspace === inScope));
      if (visible.length > 0) {
        const ids = visible.map(w => w.id);
        return {
          ...s,
          windows: s.windows.map(w => (ids.includes(w.id) ? { ...w, isMinimized: true } : w)),
          focusedId: null,
          hiddenByDesktop: ids,
        };
      }
      const restored = {
        ...s,
        windows: s.windows.map(w => (s.hiddenByDesktop.includes(w.id) ? { ...w, isMinimized: false } : w)),
        hiddenByDesktop: [],
      };
      return focusNext(restored, inScope);
    });
  }, []);

  useEffect(() => {
    const handleAppRun = (event: Event) => {
      const { app, args } = (event as CustomEvent).detail ?? {};
      if (app) openWindow(app, args);
    };
    window.addEventListener('os:app_run', handleAppRun);
    return () => window.removeEventListener('os:app_run', handleAppRun);
  }, [openWindow]);

  useEffect(() => {
    const handleOsReloadComplete = () => setState(INITIAL_STATE);
    window.addEventListener('os:reload_complete', handleOsReloadComplete);
    return () => window.removeEventListener('os:reload_complete', handleOsReloadComplete);
  }, []);

  const { windows, focusedId, workspace } = state;

  const api = useMemo(() => ({
    openWindow, closeWindow, focusWindow, minimizeWindow, restoreWindow: focusWindow, updateWindow,
    snapWindow, toggleMaximize, centerWindow, setWorkspace, moveToWorkspace, toggleDesktop,
  }), [openWindow, closeWindow, focusWindow, minimizeWindow, updateWindow,
    snapWindow, toggleMaximize, centerWindow, setWorkspace, moveToWorkspace, toggleDesktop]);

  return (
    <>
      <div id="window-frame">
        {windows.map(win => (
          <Window
            key={win.id}
            windowData={win}
            rect={getWindowRect(win, workArea)}
            workArea={workArea}
            isActive={win.id === focusedId}
            isHidden={!!win.isMinimized || (hasWorkspaces && win.workspace !== workspace)}
            onClose={closeWindow}
            onFocus={focusWindow}
            onMinimize={minimizeWindow}
            onSnap={snapWindow}
            onPlace={placeWindow}
          />
        ))}
      </div>

      {children({ windows, focusedWindowId: focusedId, workspace, workArea, ...api })}
    </>
  );
};

export default WindowManager;
