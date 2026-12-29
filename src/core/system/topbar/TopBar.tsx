import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../components/Icon';
import type { WindowManagerContextValue } from '../../windowManager/windowManager.types';
import { WORKSPACE_COUNT } from '../../windowManager/WindowManager';
import { getWindowRect, panelHeight } from '../../windowManager/workArea';
import { useDismiss } from '../../../hooks/useDismiss';
import { useNow } from '../../../hooks/useNow';
import { useOnline } from '../../../hooks/useOnline';
import { setPreferences, usePreferences } from '../preferences/desktopPreferences';
import { useNotifications } from '../notifications';
import { ActionCenter } from '../quickPanels';
import SearchPanel from '../search/SearchPanel';
import type { SearchPanelHandle } from '../search/SearchPanel';
import { lockScreen } from '../session';
import { useBarHiding } from '../useBarHiding';

export type TopBarProps = WindowManagerContextValue;

const WORKSPACES = Array.from({ length: WORKSPACE_COUNT }, (_, i) => i + 1);

/** The top panel of OnerOS 2026: workspaces, search, status and clock. */
const TopBar: React.FC<TopBarProps> = ({
  windows, focusedWindowId, workspace, workArea, openWindow, setWorkspace, moveToWorkspace,
}) => {
  const now = useNow();
  const isOnline = useOnline();
  const prefs = usePreferences();
  const { unreadCount } = useNotifications();
  const [query, setQuery] = useState('');
  const [openPanel, setOpenPanel] = useState<'search' | 'center' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchPanelRef = useRef<SearchPanelHandle>(null);
  const statusRef = useRef<HTMLButtonElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);

  const isSearchOpen = openPanel === 'search';
  const isCenterOpen = openPanel === 'center';

  const closeSearch = useCallback(() => {
    setOpenPanel(null);
    setQuery('');
    inputRef.current?.blur();
  }, []);
  const closeCenter = useCallback(() => setOpenPanel(null), []);

  useDismiss(isSearchOpen, closeSearch, searchRef);
  useDismiss(isCenterOpen, closeCenter, centerRef, statusRef);

  const isCovered = useMemo(
    () => windows.some(w => !w.isMinimized && !w.isClosing && w.workspace === workspace &&
      getWindowRect(w, workArea).top < panelHeight()),
    [windows, workspace, workArea]
  );
  const { isHidden, hoverProps } = useBarHiding(prefs.panelHiding === 'overlap', isCovered, openPanel !== null);

  // Ctrl+K search, Ctrl+Alt+S search, Ctrl+Alt+L lock, Ctrl+Alt+1..4 workspaces
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const digit = /^Digit([1-4])$/.exec(e.code);
      const isGlobal = e.ctrlKey && e.altKey && !e.getModifierState('AltGraph');
      if (((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') || (isGlobal && e.code === 'KeyS')) {
        inputRef.current?.focus();
      } else if (isGlobal && e.code === 'KeyL') {
        lockScreen();
      } else if (isGlobal && digit) {
        const target = Number(digit[1]);
        if (e.shiftKey && focusedWindowId) moveToWorkspace(focusedWindowId, target);
        else setWorkspace(target);
      } else {
        return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedWindowId, moveToWorkspace, setWorkspace]);

  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'long' });
  const isSilent = prefs.muted || prefs.volume === 0;

  return (
    <>
      {isHidden && <div className="de-edge de-edge--top" aria-hidden="true" {...hoverProps} />}

      <div
        id="os-topbar"
        className={`de-panel ${isHidden ? 'is-hidden' : ''}`}
        role="banner"
        aria-label="System top bar"
        {...hoverProps}
      >
        <div className="de-workspaces" role="group" aria-label="Workspaces">
          {WORKSPACES.map(n => (
            <button
              key={n}
              type="button"
              className={[
                n === workspace && 'is-active',
                windows.some(w => w.workspace === n && !w.isClosing) && 'has-windows',
              ].filter(Boolean).join(' ')}
              onClick={() => setWorkspace(n)}
              aria-label={`Workspace ${n}`}
              aria-pressed={n === workspace}
            >
              {n}
            </button>
          ))}
        </div>

        <div className={`de-searchbox ${isSearchOpen ? 'is-open' : ''}`} ref={searchRef}>
          <div className="de-searchfield" onClick={() => inputRef.current?.focus()}>
            <Icon name="search" size={16} />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search OnerOS"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onFocus={() => setOpenPanel('search')}
              onKeyDown={e => searchPanelRef.current?.handleKey(e)}
              aria-label="Search OnerOS"
              role="combobox"
              aria-expanded={isSearchOpen}
              aria-controls="os-search-results"
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          {isSearchOpen && (
            <SearchPanel ref={searchPanelRef} query={query} openWindow={openWindow} onClose={closeSearch} />
          )}
        </div>

        <button
          ref={statusRef}
          type="button"
          className={`de-status ${isCenterOpen ? 'is-open' : ''}`}
          onClick={() => setOpenPanel(isCenterOpen ? null : 'center')}
          onWheel={e => setPreferences({
            volume: Math.max(0, Math.min(100, prefs.volume - Math.sign(e.deltaY) * 5)),
            muted: false,
          })}
          aria-label={`Action center. ${isOnline ? 'Online' : 'Offline'}, volume ${isSilent ? 'off' : `${prefs.volume}%`}, ${time}, ${date}`}
          aria-expanded={isCenterOpen}
        >
          {prefs.doNotDisturb && <Icon name="quiet" size={16} />}
          <Icon name={isOnline ? 'network' : 'network-off'} size={16} />
          <Icon name={isSilent ? 'volume-off' : prefs.volume > 50 ? 'volume-high' : 'volume'} size={16} />
          <strong className={unreadCount > 0 ? 'has-unread' : ''}>{time}</strong>
          <span>{date}</span>
        </button>
      </div>

      {isCenterOpen && <ActionCenter ref={centerRef} openWindow={openWindow} onClose={closeCenter} />}
    </>
  );
};

export default TopBar;
