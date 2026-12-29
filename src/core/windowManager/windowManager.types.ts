import React from 'react';
import type { WindowBounds, WindowData, WindowLayoutMode } from './Window/window.types';

export interface WindowManagerState {
  windows: WindowData[];
  focusedWindowId: string | null;
  workspace: number;
  workArea: WindowBounds;
}

export interface WindowManagerActions {
  /** Open an app. `args` are passed to internal apps as props. */
  openWindow: (appName: string, args?: Record<string, unknown>) => void;
  closeWindow: (id: string) => void;
  /** Focus a window; restores it and shows its workspace when needed. */
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  updateWindow: (id: string, updates: Partial<WindowData>) => void;
  snapWindow: (id: string, mode: WindowLayoutMode) => void;
  toggleMaximize: (id: string) => void;
  centerWindow: (id: string) => void;
  setWorkspace: (workspace: number) => void;
  moveToWorkspace: (id: string, workspace: number) => void;
  /** Minimize every window of the workspace, or bring them back. */
  toggleDesktop: () => void;
}

export interface WindowManagerContextValue extends WindowManagerState, WindowManagerActions {}

export interface WindowManagerProps {
  children: (props: WindowManagerContextValue) => React.ReactNode;
}
