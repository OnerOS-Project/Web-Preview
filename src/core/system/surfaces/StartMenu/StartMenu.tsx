import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getAllApps, getApp } from '../../../apps';
import type { AppManifest } from '../../../apps/app.types';
import { AppIcon, Icon } from '../../../../components/Icon';
import type { IconName } from '../../../../components/Icon';
import { ContextMenu } from '../../../../components/ContextMenu';
import { useDismiss } from '../../../../hooks/useDismiss';
import { useTheme } from '../../appearance';
import { MAX_QUICK_LAUNCH, setPreferences, usePreferences } from '../../preferences/desktopPreferences';
import { pinApp, unpinApp, usePinnedApps } from '../../preferences/taskbarPreferences';
import { searchSystem } from '../../search';
import { PREVIEW_REPOSITORY_URL } from '../../../../constants';
import { lockScreen, powerOff, reloadDesktop, restart } from '../../session';

export interface StartMenuProps {
  onClose: () => void;
  openWindow: (appId: string, args?: Record<string, unknown>) => void;
  menuButtonRef: React.RefObject<HTMLElement>;
}

type Category = AppManifest['category'] | 'all';

const CATEGORIES: { id: Category; label: string; icon: IconName }[] = [
  { id: 'all', label: 'All', icon: 'apps' },
  { id: 'internet', label: 'Internet', icon: 'web' },
  { id: 'media', label: 'Media', icon: 'music' },
  { id: 'tools', label: 'Tools', icon: 'tool' },
  { id: 'utilities', label: 'Utilities', icon: 'briefcase' },
  { id: 'system', label: 'System', icon: 'settings' },
];

interface PowerAction {
  label: string;
  icon: IconName;
  question: string;
  run: () => void;
}

const POWER_ACTIONS: PowerAction[] = [
  { label: 'Reload UI', icon: 'windows', question: 'All windows will close.', run: reloadDesktop },
  { label: 'Restart', icon: 'restart', question: 'All windows will close and OnerOS starts again.', run: restart },
  { label: 'Power off', icon: 'power', question: 'All windows will close.', run: powerOff },
];

const StartMenu: React.FC<StartMenuProps> = ({ onClose, menuButtonRef, openWindow }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { showTopBar } = useTheme();
  const { quickLaunch } = usePreferences();
  const pinnedApps = usePinnedApps();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [menuLeft, setMenuLeft] = useState(8);
  const [power, setPower] = useState<'closed' | 'list' | PowerAction>('closed');
  const [appMenu, setAppMenu] = useState<{ x: number; y: number; appId: string } | null>(null);

  useDismiss(true, () => (power === 'closed' ? onClose() : setPower('closed')), menuRef, menuButtonRef);

  const items = useMemo(() => {
    if (query.trim()) return searchSystem(query, openWindow);
    return getAllApps()
      .filter(app => category === 'all' || app.category === category)
      .map(app => ({
        id: app.id,
        type: 'app' as const,
        title: app.name,
        subtitle: app.description,
        icon: app.icon,
        action: () => openWindow(app.id),
      }));
  }, [query, category, openWindow]);

  // The menu starts at the button that opened it.
  useLayoutEffect(() => {
    const left = menuButtonRef.current?.getBoundingClientRect().left ?? 8;
    const width = menuRef.current?.offsetWidth ?? 0;
    setMenuLeft(Math.max(8, Math.min(left - 7, window.innerWidth - width - 8)));
  }, [menuButtonRef]);

  useEffect(() => {
    // Only auto-focus on desktop (not touch devices) to prevent on-screen keyboard
    if (!('ontouchstart' in window)) searchInputRef.current?.focus();
    else menuRef.current?.focus();
  }, []);

  useEffect(() => {
    listRef.current?.children[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  const launch = (run: () => void) => {
    onClose();
    run();
  };

  const setQuickLaunch = (appId: string) => {
    if (quickLaunch.includes(appId)) {
      setPreferences({ quickLaunch: quickLaunch.filter(id => id !== appId) });
    } else {
      // The newest one takes the place of the last one when the row is full.
      setPreferences({ quickLaunch: [...quickLaunch.slice(0, MAX_QUICK_LAUNCH - 1), appId] });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Buttons in the menu keep their own Enter key.
    const isSearch = e.target === searchInputRef.current || e.target === menuRef.current;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setSelectedIndex(i => Math.max(0, Math.min(i + step, items.length - 1)));
    } else if (e.key === 'Enter' && isSearch) {
      e.preventDefault();
      const item = items[selectedIndex];
      if (item) launch(item.action);
    }
  };

  const footerButton = (label: string, icon: IconName, run: () => void) => (
    <button type="button" className="fv-startmenu-footer-btn" onClick={run} aria-label={label} title={label}>
      <Icon name={icon} size={19} />
    </button>
  );

  return (
    <div
      id="menu-start"
      className="fv-startmenu"
      ref={menuRef}
      style={{ left: menuLeft }}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-label="Start Menu"
      tabIndex={-1}
    >
      {/* Search */}
      <div className="fv-startmenu-search">
        <Icon name="search" size={18} className="fv-startmenu-search-icon" />
        <input
          ref={searchInputRef}
          type="text"
          className="fv-startmenu-search-input"
          placeholder="Search apps..."
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setSelectedIndex(0);
          }}
          aria-label="Search applications"
        />
        {query && (
          <button
            type="button"
            className="fv-startmenu-search-clear"
            onClick={() => {
              setQuery('');
              setSelectedIndex(0);
              searchInputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="fv-startmenu-categories" role="tablist" aria-label="Categories">
        {CATEGORIES.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={!query && category === id}
            className={`fv-startmenu-category ${!query && category === id ? 'is-active' : ''}`}
            onClick={() => {
              setQuery('');
              setCategory(id);
              setSelectedIndex(0);
            }}
          >
            <Icon name={icon} size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* App list */}
      <div className="fv-startmenu-apps" ref={listRef}>
        {items.length === 0 ? (
          <div className="fv-startmenu-empty">No results found</div>
        ) : (
          items.map((item, idx) => {
            const isQuick = quickLaunch.includes(item.id);
            return (
              <div
                key={`${item.type}-${item.id}`}
                className={`fv-startmenu-app ${idx === selectedIndex ? 'fv-startmenu-app--selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onContextMenu={e => {
                  e.preventDefault();
                  if (item.type === 'app') setAppMenu({ x: e.clientX, y: e.clientY, appId: item.id });
                }}
              >
                <button type="button" className="fv-startmenu-app-open" onClick={() => launch(item.action)}>
                  <span className="fv-startmenu-app-icon">
                    <AppIcon icon={item.icon} size={20} />
                  </span>
                  <span className="fv-startmenu-app-info">
                    <span className="fv-startmenu-app-name">{item.title}</span>
                    {item.subtitle && <span className="fv-startmenu-app-desc">{item.subtitle}</span>}
                  </span>
                </button>
                {item.type === 'app' && (
                  <button
                    type="button"
                    className={`fv-startmenu-pin ${isQuick ? 'is-active' : ''}`}
                    onClick={() => setQuickLaunch(item.id)}
                    aria-pressed={isQuick}
                    aria-label={`${isQuick ? 'Remove from' : 'Add to'} quick launch: ${item.title}`}
                    title={isQuick ? 'Remove from quick launch' : 'Add to quick launch'}
                  >
                    <Icon name="pin" size={15} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="fv-startmenu-footer">
        {quickLaunch.map(appId => {
          const app = getApp(appId);
          return app && (
            <button
              key={appId}
              type="button"
              className="fv-startmenu-footer-btn fv-startmenu-quick"
              onClick={() => launch(() => openWindow(appId))}
              aria-label={app.name}
              title={app.name}
            >
              <AppIcon icon={app.icon} size={19} />
            </button>
          );
        })}
        <div className="fv-startmenu-footer-spacer" />
        {footerButton('GitHub', 'github', () => { window.open(PREVIEW_REPOSITORY_URL, '_blank', 'noopener'); })}
        {footerButton('Personalization', 'palette', () => launch(() => openWindow('personalization')))}
        {footerButton('Settings', 'settings', () => launch(() => openWindow('settings')))}
        {footerButton('Lock screen', 'lock', () => launch(lockScreen))}
        {footerButton('Power', 'power', () => setPower(p => (p === 'closed' ? 'list' : 'closed')))}
      </div>

      {power === 'list' && (
        <div className="fv-startmenu-power" role="menu" aria-label="Power">
          {POWER_ACTIONS.map(action => (
            <button key={action.label} type="button" role="menuitem" onClick={() => setPower(action)}>
              <Icon name={action.icon} size={18} />
              {action.label}
            </button>
          ))}
        </div>
      )}

      {typeof power === 'object' && (
        <div className="fv-startmenu-confirm-area">
          <div className="fv-startmenu-confirm" role="alertdialog" aria-label={power.label}>
            <h3>{power.label}?</h3>
            <p>{power.question}</p>
            <div>
              <button type="button" onClick={() => setPower('closed')}>Cancel</button>
              <button type="button" className="is-primary" autoFocus onClick={() => launch(power.run)}>
                {power.label}
              </button>
            </div>
          </div>
        </div>
      )}

      {appMenu && (
        <ContextMenu
          x={appMenu.x}
          y={appMenu.y}
          title={getApp(appMenu.appId)?.name}
          onClose={() => setAppMenu(null)}
          entries={[
            { label: 'Open', icon: 'next', onSelect: () => launch(() => openWindow(appMenu.appId)) },
            'separator',
            pinnedApps.includes(appMenu.appId)
              ? { label: `Unpin from ${showTopBar ? 'dock' : 'taskbar'}`, icon: 'dock', onSelect: () => unpinApp(appMenu.appId) }
              : { label: `Pin to ${showTopBar ? 'dock' : 'taskbar'}`, icon: 'dock', onSelect: () => pinApp(appMenu.appId) },
            {
              label: quickLaunch.includes(appMenu.appId) ? 'Remove from quick launch' : 'Add to quick launch',
              icon: 'pin',
              onSelect: () => setQuickLaunch(appMenu.appId),
            },
          ]}
        />
      )}
    </div>
  );
};

export default StartMenu;
