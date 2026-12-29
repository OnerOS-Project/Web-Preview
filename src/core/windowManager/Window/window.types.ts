import React from 'react';

export interface WindowSize {
  width: number;
  height: number;
}

export interface WindowPosition {
  x: number;
  y: number;
}

export type WindowType = 'iframe' | 'embed' | 'internal-component';

export type WindowLayoutMode = 'floating' | 'maximized' | 'left' | 'right' | 'left-quarter' | 'right-quarter' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface WindowBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface WindowData {
  id: string;
  title: string;
  size: WindowSize;
  src?: string;
  type?: WindowType;
  component?: React.ComponentType<any>;
  appId?: string;
  icon?: string;
  minSize?: WindowSize;
  maxSize?: WindowSize;
  zIndex?: number;
  isMinimized?: boolean;
  isClosing?: boolean;
  layoutMode: WindowLayoutMode;
  /** Geometry while floating; kept while the window is snapped or maximized. */
  bounds: WindowBounds;
  /** Workspace from 1 to 4. */
  workspace: number;
  externalUrl?: string;
  /** Extra props for an internal app, such as the settings page to show. */
  args?: Record<string, unknown>;
}

export interface WindowProps {
  windowData: WindowData;
  /** Where the window is on the screen. */
  rect: WindowBounds;
  workArea: WindowBounds;
  isActive: boolean;
  /** On another workspace, or minimized. The app keeps running. */
  isHidden: boolean;
  onClose: (id: string) => void;
  onFocus: (id: string) => void;
  onMinimize: (id: string) => void;
  onSnap: (id: string, mode: WindowLayoutMode) => void;
  /** Set the geometry of a floating window. */
  onPlace: (id: string, bounds: WindowBounds) => void;
}

export interface WindowHeaderProps {
  title: string;
  icon?: string;
  isMaximized?: boolean;
  externalUrl?: string;
  onDoubleClick: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  onClose: () => void;
}

export interface WindowContentProps {
  windowData: WindowData;
  onFocus: () => void;
  onClose: () => void;
}
