import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StartMenu } from '../StartMenu';
import { Clock } from '../Clock';
import { AppSwitcher } from '../AppSwitcher';
import type { ScreenEdge } from '../../layout';
import type { WindowManagerContextValue } from '../../../windowManager/windowManager.types';
import { WORKSPACE_COUNT } from '../../../windowManager/WindowManager';
import { DOCK_GAP, dockHeight, getWindowRect } from '../../../windowManager/workArea';
import { useTheme } from '../../appearance';
import { getApp } from '../../../apps';
import { AppIcon, Icon } from '../../../../components/Icon';
import { ContextMenu } from '../../../../components/ContextMenu';
import type { ContextMenuEntry } from '../../../../components/ContextMenu';
import { pinApp, unpinApp, usePinnedApps } from '../../preferences/taskbarPreferences';
import { usePreferences } from '../../preferences/desktopPreferences';
import { useBarHiding } from '../../useBarHiding';
import { deriveTaskbarItems, getNextWindow } from './taskbarState';
import type { TaskbarItem } from './taskbarState';
import ScrollArrows from './ScrollArrows';
import NotificationBell from '../Notifications/NotificationBell';

export interface TaskbarProps extends WindowManagerContextValue {
  position?: ScreenEdge;
  /** OnerOS 2026: this is the dock, and the panel above has the clock. */
  showTopBar?: boolean;
}

const Taskbar: React.FC<TaskbarProps> = props => {
  const {
    windows, focusedWindowId, workspace, workArea, openWindow, closeWindow, focusWindow, minimizeWindow,
    snapWindow, toggleMaximize, centerWindow, moveToWorkspace, toggleDesktop,
    position = 'bottom', showTopBar = false,
  } = props;
  const theme = useTheme();
  const prefs = usePreferences();
  const pinnedApps = usePinnedApps();
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false);
  const [isAppSwitcherOpen, setIsAppSwitcherOpen] = useState(false);
  const [hiddenByReload, setHiddenByReload] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number; item: TaskbarItem } | null>(null);
  const appsRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLDivElement>(null);

  const items = useMemo(
    () => deriveTaskbarItems(windows, pinnedApps, focusedWindowId, showTopBar),
    [windows, pinnedApps, focusedWindowId, showTopBar]
  );

  const isCovered = useMemo(() => {
    const dockTop = window.innerHeight - dockHeight() - DOCK_GAP;
    return windows.some(w => {
      if (w.isMinimized || w.isClosing || w.workspace !== workspace) return false;
      const rect = getWindowRect(w, workArea);
      return rect.top + rect.height > dockTop;
    });
  }, [windows, workspace, workArea]);

  const { isHidden, hoverProps } = useBarHiding(
    showTopBar && prefs.dockHiding === 'overlap',
    isCovered,
    isStartMenuOpen || isAppSwitcherOpen || menu !== null
  );

  useEffect(() => {
    const handleReload = () => {
      setIsStartMenuOpen(false);
      setIsAppSwitcherOpen(false);
      setHiddenByReload(true);
    };
    const handleReloadComplete = () => setHiddenByReload(false);
    const handleOpenMenu = () => setIsStartMenuOpen(true);
    window.addEventListener('os:reload', handleReload);
    window.addEventListener('os:reload_complete', handleReloadComplete);
    window.addEventListener('os:open_menu', handleOpenMenu);
    return () => {
      window.removeEventListener('os:reload', handleReload);
      window.removeEventListener('os:reload_complete', handleReloadComplete);
      window.removeEventListener('os:open_menu', handleOpenMenu);
    };
  }, []);

  // Ctrl+Alt+Space start menu, Ctrl+Alt+Tab or W switcher, Ctrl+Alt+D desktop.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // AltGr is Ctrl+Alt on many keyboards and types letters.
      if (!e.ctrlKey || !e.altKey || e.getModifierState('AltGraph')) return;
      if (e.code === 'Space') setIsStartMenuOpen(open => !open);
      else if (e.code === 'KeyW' || e.code === 'Tab') setIsAppSwitcherOpen(open => !open);
      else if (e.code === 'KeyD') toggleDesktop();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleDesktop]);

  // On narrow screens the dock scrolls; keep the active app in view.
  useEffect(() => {
    appsRef.current?.querySelector('.fv-taskbar-app--focused')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [focusedWindowId]);

  const closeMenu = useCallback(() => setMenu(null), []);
  const closeStartMenu = useCallback(() => setIsStartMenuOpen(false), []);
  const closeAppSwitcher = useCallback(() => setIsAppSwitcherOpen(false), []);
  const toggleStartMenu = () => setIsStartMenuOpen(open => !open);

  const handleItemClick = (item: TaskbarItem) => {
    const next = getNextWindow(item, focusedWindowId);
    if (!next) openWindow(item.appId);
    else if (next.id === focusedWindowId && !next.isMinimized) minimizeWindow(next.id);
    else focusWindow(next.id);
  };

  const getMenuEntries = (item: TaskbarItem): ContextMenuEntry[] => {
    const app = getApp(item.appId);
    const target = item.windows.find(w => w.id === focusedWindowId) ?? getNextWindow(item, null);
    const isPinned = pinnedApps.includes(item.appId);
    return [
      ...(item.windows.length > 1
        ? [...item.windows.map((w, i): ContextMenuEntry => ({
            label: `${w.title} (${i + 1})`, icon: 'window', onSelect: () => focusWindow(w.id),
          })), 'separator' as const]
        : []),
      app && (!target || !app.singleInstance) && {
        label: target ? 'Open new instance' : 'Open', icon: 'plus', onSelect: () => openWindow(item.appId),
      },
      app && (isPinned
        ? { label: 'Unpin', icon: 'pin', onSelect: () => unpinApp(item.appId) }
        : { label: 'Pin', icon: 'pin', onSelect: () => pinApp(item.appId) }),
      ...(target ? [
        'separator' as const,
        { label: 'Snap Left', icon: 'left' as const, onSelect: () => snapWindow(target.id, 'left') },
        { label: 'Snap Right', icon: 'right' as const, onSelect: () => snapWindow(target.id, 'right') },
        {
          label: target.layoutMode === 'maximized' ? 'Restore Window' : 'Maximize Window',
          icon: target.layoutMode === 'maximized' ? 'restore' as const : 'maximize' as const,
          onSelect: () => toggleMaximize(target.id),
        },
        target.isMinimized
          ? { label: 'Show Window', icon: 'up' as const, onSelect: () => focusWindow(target.id) }
          : { label: 'Minimize Window', icon: 'minus' as const, onSelect: () => minimizeWindow(target.id) },
      ] : []),
      ...(target && showTopBar ? [
        'separator' as const,
        ...Array.from({ length: WORKSPACE_COUNT }, (_, i) => i + 1)
          .filter(n => n !== target.workspace)
          .map((n): ContextMenuEntry => ({
            label: `Move to workspace ${n}`, icon: 'windows', onSelect: () => moveToWorkspace(target.id, n),
          })),
      ] : []),
      ...(target ? [
        'separator' as const,
        {
          label: item.windows.length > 1 ? 'Close all windows' : 'Close app',
          icon: 'close' as const,
          danger: true,
          onSelect: () => item.windows.forEach(w => closeWindow(w.id)),
        },
      ] : []),
    ];
  };

  const openItemMenu = (e: React.MouseEvent, item: TaskbarItem) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu({ x: rect.left, y: rect.top - DOCK_GAP, item });
  };

  return (
    <>
      {isAppSwitcherOpen && (
        <AppSwitcher
          windows={windows}
          focusedWindowId={focusedWindowId}
          focusWindow={focusWindow}
          closeWindow={closeWindow}
          toggleMaximize={toggleMaximize}
          centerWindow={centerWindow}
          onClose={closeAppSwitcher}
        />
      )}

      {isHidden && <div className="de-edge de-edge--bottom" aria-hidden="true" {...hoverProps} />}

      <div
        id="os-taskbar"
        className={`fv-taskbar ${theme.taskbarClass} ${isHidden ? 'fv-taskbar--hidden' : ''}`}
        style={{ display: hiddenByReload ? 'none' : undefined }}
        data-position={position}
        role="toolbar"
        aria-label={showTopBar ? 'Dock' : 'Taskbar'}
        {...hoverProps}
      >
        {/* LEFT ZONE: System launcher */}
        <div className="fv-taskbar-left">
          <div
            className="menu fv-taskbar-menu"
            ref={menuButtonRef}
            onClick={toggleStartMenu}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleStartMenu();
              }
            }}
            role="button"
            aria-label="Open Start Menu"
            aria-expanded={isStartMenuOpen}
            title="Start Menu"
            tabIndex={0}
          >
            <div className="fv-taskbar-menu-icon">
              <div className="menu-square fv-taskbar-menu-dot"></div>
              <div className="menu-square fv-taskbar-menu-dot"></div>
              <div className="menu-square fv-taskbar-menu-dot"></div>
              <div className="menu-square fv-taskbar-menu-dot"></div>
            </div>
          </div>
        </div>

        {/* CENTER ZONE: Applications */}
        <ScrollArrows listRef={appsRef}>
          <div className="apps fv-taskbar-center" ref={appsRef}>
            {items.map(item => {
              const state = item.isFocused ? 'focused' : item.isMinimized ? 'minimized' : 'open';
              const isRunning = item.windows.length > 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={[
                    'fv-taskbar-app',
                    isRunning && `fv-taskbar-app--${state}`,
                    item.windows.length > 1 && 'fv-taskbar-app--several',
                  ].filter(Boolean).join(' ')}
                  title={item.name}
                  data-app={item.appId}
                  onClick={() => handleItemClick(item)}
                  onContextMenu={e => openItemMenu(e, item)}
                  aria-label={item.name}
                  aria-current={item.isFocused ? 'true' : undefined}
                >
                  <AppIcon icon={item.icon} size={22} className="app" />
                </button>
              );
            })}
          </div>
        </ScrollArrows>

        {/* RIGHT ZONE: System controls */}
        <div className="fv-taskbar-right">
          <button
            type="button"
            className="fv-notif-bell fv-taskbar-switcher"
            onClick={() => setIsAppSwitcherOpen(open => !open)}
            aria-label="Open App Switcher"
            title="App Switcher"
          >
            <Icon name="windows" size={20} />
          </button>
          <NotificationBell />
          {!showTopBar && <Clock className="fv-taskbar-clock" position={position} />}
        </div>
      </div>

      {isStartMenuOpen && (
        <StartMenu
          onClose={closeStartMenu}
          openWindow={openWindow}
          menuButtonRef={menuButtonRef}
        />
      )}

      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          above
          title={menu.item.name}
          entries={getMenuEntries(menu.item)}
          onClose={closeMenu}
        />
      )}
    </>
  );
};

export default Taskbar;
