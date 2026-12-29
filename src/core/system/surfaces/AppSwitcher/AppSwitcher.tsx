import React, { useCallback, useEffect, useRef, useState } from "react";
import type { WindowData } from "../../../windowManager/Window/window.types";
import { AppIcon, Icon } from '../../../../components/Icon';
import { ContextMenu } from '../../../../components/ContextMenu';
import { getApp } from '../../../apps';
import "./AppSwitcher.css";

export interface AppSwitcherProps {
  windows: WindowData[];
  focusedWindowId?: string | null;
  focusWindow: (id: string) => void;
  closeWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
  centerWindow: (id: string) => void;
  onClose: () => void;
}

const AppSwitcher: React.FC<AppSwitcherProps> = ({
  windows, focusedWindowId, focusWindow, closeWindow, toggleMaximize, centerWindow, onClose,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; window: WindowData } | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  // Last used first, so the second entry is the window used before this one.
  const items = windows
    .filter(w => !w.isClosing)
    .sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0));
  const [highlighted, setHighlighted] = useState(items.length > 1 ? 1 : 0);
  const index = Math.min(highlighted, Math.max(0, items.length - 1));

  useEffect(() => {
    ref.current?.focus();
  }, []);

  const selectWindow = (id: string) => {
    onClose();
    focusWindow(id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = (by: number) => items.length && setHighlighted((index + by + items.length) % items.length);
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") step(-1);
    else if (e.key === "Tab") step(e.shiftKey ? -1 : 1);
    else if (e.key === "Delete" && items[index]) closeWindow(items[index].id);
    else if (e.key === "Enter" || e.key === " ") {
      if (items[index]) selectWindow(items[index].id);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      className="app-switcher-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Switch Application"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="app-switcher" role="menu" tabIndex={-1} onKeyDown={onKeyDown} ref={ref}>
        <div className="app-switcher-title">
          <Icon name="windows" size={16} />
          <span>Switch Application</span>
        </div>

        <div className="app-switcher-list">
          {items.length === 0 && <div className="app-switcher-empty">No open windows</div>}
          {items.map((w, idx) => (
            <div
              key={w.id}
              role="menuitem"
              className={`app-switcher-item${idx === index ? ' highlight' : ''}`}
              onClick={() => selectWindow(w.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, window: w });
              }}
              onMouseMove={() => setHighlighted(idx)}
              aria-current={idx === index}
            >
              <div className="app-switcher-item-icon">
                <AppIcon icon={w.icon} size={20} />
              </div>
              <div className="app-switcher-item-text">
                <div className="app-switcher-item-name">{w.title}</div>
                <div className="app-switcher-item-id">
                  {[getApp(w.appId || '')?.description, w.isMinimized && 'minimized'].filter(Boolean).join(' · ')}
                </div>
              </div>
              {w.id === focusedWindowId && <div className="app-switcher-item-active-dot" />}
            </div>
          ))}
        </div>
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.window.title}
          onClose={closeContextMenu}
          entries={[
            { label: 'Switch to this app', icon: 'next', onSelect: () => selectWindow(contextMenu.window.id) },
            {
              label: contextMenu.window.layoutMode === 'maximized' ? 'Restore Window' : 'Maximize Window',
              icon: contextMenu.window.layoutMode === 'maximized' ? 'restore' : 'maximize',
              onSelect: () => toggleMaximize(contextMenu.window.id),
            },
            { label: 'Center on screen', icon: 'window', onSelect: () => centerWindow(contextMenu.window.id) },
            'separator',
            { label: 'Close app', icon: 'close', danger: true, onSelect: () => closeWindow(contextMenu.window.id) },
          ]}
        />
      )}
    </div>
  );
};

export default AppSwitcher;
