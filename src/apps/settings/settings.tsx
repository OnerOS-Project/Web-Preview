import React, { useCallback, useEffect, useRef, useState } from 'react';
import { APP_VERSION } from '../../constants';
import { AppIcon, Icon } from '../../components/Icon';
import { Slider, Switch } from '../../components/controls';
import { getAllApps } from '../../core/apps';
import {
  THEMES, WALLPAPERS, applyAccentColor, applyWallpaper, getCurrentAccentColor, getStoredWallpaper,
  isHexColor, persistWallpaper, resetAppearance, setTheme, useTheme,
} from '../../core/system/appearance';
import type { WallpaperFit, WallpaperType } from '../../core/system/appearance';
import { notify } from '../../core/system/notifications';
import { setPreferences, usePreferences } from '../../core/system/preferences/desktopPreferences';
import type { WindowFrames } from '../../core/system/preferences/desktopPreferences';
import { pinApp, unpinApp, usePinnedApps } from '../../core/system/preferences/taskbarPreferences';
import { lockScreen, openApp } from '../../core/system/session';
import { useDismiss } from '../../hooks/useDismiss';
import { SETTINGS_PAGES } from './pages';
import type { SettingsPage } from './pages';
import './settings.css';

const SNAP_STORAGE_KEY = 'os_snap_enabled';

/** The first six are the accents of OnerOS DE, the others were in Personalization. */
const ACCENTS = [
  { name: 'Green', color: '#47b895' },
  { name: 'Light blue', color: '#60a5fa' },
  { name: 'Violet', color: '#a78bfa' },
  { name: 'Light pink', color: '#f472b6' },
  { name: 'Light red', color: '#f87171' },
  { name: 'Orange', color: '#f59e0b' },
  { name: 'Blue', color: '#3b82f6' },
  { name: 'Red', color: '#ef4444' },
  { name: 'Purple', color: '#8b5cf6' },
  { name: 'Pink', color: '#ec4899' },
];

const SHORTCUTS: { title: string; keys: [string, string][] }[] = [
  {
    title: 'Desktop',
    keys: [
      ['Ctrl + K', 'Search'],
      ['Ctrl + Alt + S', 'Search'],
      ['Ctrl + Alt + Space', 'Start menu'],
      ['Ctrl + Alt + W', 'App switcher'],
      ['Ctrl + Alt + D', 'Show desktop, and back'],
      ['Ctrl + Alt + L', 'Lock screen'],
      ['Ctrl + Alt + 1 to 4', 'Go to a workspace'],
      ['Ctrl + Alt + Shift + 1 to 4', 'Move the window to a workspace'],
    ],
  },
  {
    title: 'Active window',
    keys: [
      ['Ctrl + Left / Right', 'Snap to a half, again to restore'],
      ['Ctrl + Up', 'Maximize or restore'],
      ['Ctrl + Down', 'Restore, quarter, then minimize'],
    ],
  },
  {
    title: 'App switcher',
    keys: [
      ['Arrows / Tab', 'Choose a window'],
      ['Enter', 'Switch to it'],
      ['Delete', 'Close it'],
      ['Esc', 'Cancel'],
    ],
  },
];

const Card: React.FC<{ title?: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className="set-group">
    {title && <h3>{title}</h3>}
    <div className="set-card">{children}</div>
    {note && <p className="set-note">{note}</p>}
  </section>
);

const Row: React.FC<{ title: string; description?: string; stacked?: boolean; children?: React.ReactNode }> = ({
  title, description, stacked, children,
}) => (
  <div className={`set-row ${stacked ? 'is-stacked' : ''}`}>
    <div className="set-row-text">
      <span>{title}</span>
      {description && <small>{description}</small>}
    </div>
    {children}
  </div>
);

const Choice: React.FC<{
  label: string; isActive: boolean; onSelect: () => void; className?: string; children: React.ReactNode;
}> = ({ label, isActive, onSelect, className = '', children }) => (
  <button type="button" className={`set-choice ${className} ${isActive ? 'is-active' : ''}`} aria-pressed={isActive} onClick={onSelect}>
    <span className="set-choice-preview">{children}</span>
    <span className="set-choice-label">{label}</span>
  </button>
);

/** Colour picker with a text field; a half-typed code stays in the field only. */
const ColorField: React.FC<{ label: string; value: string; onChange: (color: string) => void; disabled?: boolean }> = ({
  label, value, onChange, disabled,
}) => {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <span className="set-color">
      <input type="color" aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)} />
      <input
        type="text"
        aria-label={`${label}, hex code`}
        value={text}
        disabled={disabled}
        maxLength={7}
        spellCheck={false}
        className={isHexColor(text) ? '' : 'is-invalid'}
        onChange={e => {
          setText(e.target.value);
          if (isHexColor(e.target.value)) onChange(e.target.value.toLowerCase());
        }}
        onBlur={() => setText(value)}
      />
    </span>
  );
};

const AppearancePage: React.FC = () => {
  const theme = useTheme();
  const prefs = usePreferences();
  const [accent, setAccent] = useState(getCurrentAccentColor);

  useEffect(() => setAccent(getCurrentAccentColor()), [theme.id]);

  const changeAccent = (color: string) => {
    applyAccentColor(color);
    setAccent(color);
  };

  const reset = () => {
    resetAppearance();
    setAccent(getCurrentAccentColor());
  };

  return (
    <>
      {theme.showTopBar && (
        <Card>
          <Row title="Style" description="Opaque is faster on older computers.">
            <Choice label="Opaque" isActive={prefs.style === 'opaque'} onSelect={() => setPreferences({ style: 'opaque' })}>
              <span className="set-mini-window" />
            </Choice>
            <Choice label="Glass" isActive={prefs.style === 'glass'} onSelect={() => setPreferences({ style: 'glass' })}>
              <span className="set-mini-window is-glass" />
            </Choice>
          </Row>
          {prefs.style === 'glass' && (
            <Row title="Amount of Glass" description={prefs.powerSaving ? 'Power saving turns Glass off.' : undefined}>
              <Slider label="Amount of Glass" value={prefs.glass} onChange={glass => setPreferences({ glass })} />
            </Row>
          )}
          <Row title="Animations" description="Short ones: menus, panels, dock and windows.">
            <Switch label="Animations" checked={prefs.animations} onChange={animations => setPreferences({ animations })} />
          </Row>
        </Card>
      )}

      <Card title="Accent" note={theme.supportsAccentColors ? undefined : 'This theme does not support accent colors.'}>
        <Row title="Accent color" stacked>
          <span className="set-swatches">
            {ACCENTS.map(({ name, color }) => (
              <button
                key={color}
                type="button"
                style={{ background: color }}
                aria-label={name}
                aria-pressed={accent === color}
                title={name}
                disabled={!theme.supportsAccentColors}
                onClick={() => changeAccent(color)}
              >
                {accent === color && <Icon name="check" size={16} />}
              </button>
            ))}
          </span>
        </Row>
        <Row title="Custom color">
          <ColorField label="Custom accent color" value={accent} onChange={changeAccent} disabled={!theme.supportsAccentColors} />
        </Row>
      </Card>

      <Card title="Desktop theme" note="OnerOS 2026 is the layout of OnerOS DE. The others keep the classic taskbar.">
        <div className="set-grid">
          {THEMES.map(({ id, name, preview }) => (
            <Choice
              key={id}
              label={name}
              isActive={theme.id === id}
              onSelect={() => theme.id !== id && setTheme(id)}
              className={`set-theme set-theme--${preview}`}
            >
              <span className="set-theme-window" />
              <span className="set-theme-bar" />
            </Choice>
          ))}
        </div>
      </Card>

      <Card>
        <Row title="Default appearance" description="Theme, accent, wallpaper and desktop preferences.">
          <button type="button" className="de-button" onClick={reset}>Reset</button>
        </Row>
      </Card>
    </>
  );
};

const WallpaperPage: React.FC = () => {
  const [wallpaper, setWallpaper] = useState(getStoredWallpaper);

  const change = (changes: Partial<{ type: WallpaperType; color: string; fit: WallpaperFit }>) => {
    const next = { ...wallpaper, ...changes };
    setWallpaper(next);
    applyWallpaper(next.type, next.color, next.fit);
    persistWallpaper(next.type, next.color, next.fit);
  };

  return (
    <>
      <Card title="Pictures">
        <div className="set-grid">
          {WALLPAPERS.map(({ id, name, thumbnail }) => (
            <Choice key={id} label={name} isActive={wallpaper.type === id} onSelect={() => change({ type: id })}>
              <img src={`${process.env.PUBLIC_URL}${thumbnail}`} alt="" loading="lazy" />
            </Choice>
          ))}
          <Choice label="Color" isActive={wallpaper.type === 'color'} onSelect={() => change({ type: 'color' })}>
            <span className="set-fill" style={{ background: wallpaper.color }} />
          </Choice>
        </div>
      </Card>
      <Card>
        <Row title="Color" description="Used when no picture is chosen.">
          <ColorField label="Wallpaper color" value={wallpaper.color} onChange={color => change({ type: 'color', color })} />
        </Row>
        <Row title="Picture size">
          <select value={wallpaper.fit} aria-label="Picture size" onChange={e => change({ fit: e.target.value as WallpaperFit })}>
            <option value="fill">Fill the screen</option>
            <option value="fit">Show the whole picture</option>
          </select>
        </Row>
      </Card>
    </>
  );
};

const FRAMES: { id: WindowFrames; label: string }[] = [
  { id: 'large', label: 'Large' },
  { id: 'small', label: 'Small' },
  { id: 'none', label: 'None' },
];

const WindowsPage: React.FC = () => {
  const theme = useTheme();
  const { frames } = usePreferences();
  const [snapEnabled, setSnapEnabled] = useState(() => localStorage.getItem(SNAP_STORAGE_KEY) !== 'false');

  const changeSnap = (enabled: boolean) => {
    setSnapEnabled(enabled);
    localStorage.setItem(SNAP_STORAGE_KEY, String(enabled));
    window.dispatchEvent(new CustomEvent('fv:snap-setting-changed', { detail: { enabled } }));
  };

  return (
    <>
      {theme.showTopBar && (
        <Card>
          <Row title="Frame">
            {FRAMES.map(({ id, label }) => (
              <Choice key={id} label={label} isActive={frames === id} onSelect={() => setPreferences({ frames: id })}>
                <span className={`set-mini-window is-${id}`} />
              </Choice>
            ))}
          </Row>
        </Card>
      )}
      <Card>
        <Row title="Auto-snap windows" description="Snap windows dragged to a screen edge. Ctrl+Arrow shortcuts always work.">
          <Switch label="Auto-snap windows" checked={snapEnabled} onChange={changeSnap} />
        </Row>
      </Card>
    </>
  );
};

const DockPage: React.FC = () => {
  const theme = useTheme();
  const prefs = usePreferences();
  const pinned = usePinnedApps();

  return (
    <>
      {theme.showTopBar && (
        <Card>
          <Row title="Hide the panel" description="Move the pointer to the upper edge to show it.">
            <select value={prefs.panelHiding} aria-label="Hide the panel" onChange={e => setPreferences({ panelHiding: e.target.value as 'never' | 'overlap' })}>
              <option value="never">Never</option>
              <option value="overlap">When a window covers it</option>
            </select>
          </Row>
          <Row title="Hide the dock" description="Move the pointer to the lower edge to show it.">
            <select value={prefs.dockHiding} aria-label="Hide the dock" onChange={e => setPreferences({ dockHiding: e.target.value as 'never' | 'overlap' })}>
              <option value="never">Never</option>
              <option value="overlap">When a window covers it</option>
            </select>
          </Row>
          <Row title="Enlarge icons under the pointer">
            <Switch label="Enlarge icons under the pointer" checked={prefs.dockZoom} onChange={dockZoom => setPreferences({ dockZoom })} />
          </Row>
        </Card>
      )}
      <Card title="Pinned apps">
        {getAllApps().map(app => (
          <div className="set-row" key={app.id}>
            <span className="set-row-icon"><AppIcon icon={app.icon} size={18} /></span>
            <div className="set-row-text"><span>{app.name}</span></div>
            <Switch
              label={`Pin ${app.name}`}
              checked={pinned.includes(app.id)}
              onChange={isPinned => (isPinned ? pinApp(app.id) : unpinApp(app.id))}
            />
          </div>
        ))}
      </Card>
    </>
  );
};

const DisplayPage: React.FC = () => {
  const prefs = usePreferences();
  return (
    <Card note="These change the picture of this page only, not the screen itself.">
      <Row title="Brightness">
        <Slider label="Brightness" min={20} value={prefs.brightness} onChange={brightness => setPreferences({ brightness })} />
      </Row>
      <Row title="Night light" description="Warmer colors for the evening.">
        <Switch label="Night light" checked={prefs.nightLight} onChange={nightLight => setPreferences({ nightLight })} />
      </Row>
      <Row title="Power saving" description="Turns Glass and animations off.">
        <Switch label="Power saving" checked={prefs.powerSaving} onChange={powerSaving => setPreferences({ powerSaving })} />
      </Row>
    </Card>
  );
};

const SoundPage: React.FC = () => {
  const { volume, muted } = usePreferences();
  return (
    <Card note="Sound of web apps in frames, such as iVOD, has its own controls.">
      <Row title="Volume">
        <Slider label="Volume" value={volume} onChange={value => setPreferences({ volume: value, muted: false })} />
      </Row>
      <Row title="Mute">
        <Switch label="Mute" checked={muted} onChange={value => setPreferences({ muted: value })} />
      </Row>
    </Card>
  );
};

const NotificationsPage: React.FC = () => {
  const { doNotDisturb, noticeTime } = usePreferences();
  return (
    <Card>
      <Row title="Do not disturb" description="Notifications go to the list without showing up.">
        <Switch label="Do not disturb" checked={doNotDisturb} onChange={value => setPreferences({ doNotDisturb: value })} />
      </Row>
      <Row title="Show notifications for">
        <Slider label="Seconds" min={2} max={20} unit=" s" value={noticeTime} onChange={value => setPreferences({ noticeTime: value })} />
      </Row>
      <Row title="Try it">
        <button type="button" className="de-button" onClick={() => notify('Test notification', 'This is how notifications look.', 'success')}>
          Send a notification
        </button>
      </Row>
    </Card>
  );
};

const LOCK_TIMES = [0, 1, 5, 10, 30];

const LockPage: React.FC = () => {
  const { lockAfter, loginAtStart, askPassword } = usePreferences();
  return (
    <Card note="The Web Preview has no accounts. The demo password is shown on the screen and protects nothing.">
      <Row title="Login screen at startup">
        <Switch label="Login screen at startup" checked={loginAtStart} onChange={value => setPreferences({ loginAtStart: value })} />
      </Row>
      <Row title="Ask for the demo password">
        <Switch label="Ask for the demo password" checked={askPassword} onChange={value => setPreferences({ askPassword: value })} />
      </Row>
      <Row title="Lock when idle">
        <select value={lockAfter} aria-label="Lock when idle" onChange={e => setPreferences({ lockAfter: Number(e.target.value) })}>
          {LOCK_TIMES.map(minutes => (
            <option key={minutes} value={minutes}>
              {minutes === 0 ? 'Never' : `After ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`}
            </option>
          ))}
        </select>
      </Row>
      <Row title="Lock now">
        <button type="button" className="de-button" onClick={lockScreen}>Lock screen</button>
      </Row>
    </Card>
  );
};

const ShortcutsPage: React.FC = () => (
  <>
    {SHORTCUTS.map(({ title, keys }) => (
      <Card key={title} title={title}>
        {keys.map(([combination, action]) => (
          <Row key={combination} title={action}><kbd>{combination}</kbd></Row>
        ))}
      </Card>
    ))}
  </>
);

const AboutPage: React.FC = () => (
  <>
    <Card>
      <Row title="OnerOS Web Preview" description="Desktop of OnerOS in the browser"><span className="set-value">{APP_VERSION}</span></Row>
      <Row title="Browser"><span className="set-value">{navigator.userAgent.match(/(Firefox|Edg|OPR|Chrome|Safari)\/[\d.]+/)?.[0] ?? 'Unknown'}</span></Row>
      <Row title="Screen"><span className="set-value">{window.innerWidth} × {window.innerHeight}</span></Row>
    </Card>
    <Card>
      <Row title="Tools" description="System utilities and developer tools">
        <button type="button" className="de-button" onClick={() => openApp('toolsapp')}>Open</button>
      </Row>
      <Row title="Welcome window" description="About this preview and what is new">
        <button type="button" className="de-button" onClick={() => openApp('welcome')}>Open</button>
      </Row>
      <Row title="Source code" description="github.com/OnerOS-Project/Web-Preview">
        <a className="de-button" href="https://github.com/OnerOS-Project/Web-Preview" target="_blank" rel="noreferrer">Open</a>
      </Row>
    </Card>
    <p className="set-note">
      &copy; 2025-2026 - OnerOS Project by <a href="https://klubuntu.eu.org/" target="_blank" rel="noreferrer">Klubuntu</a>
    </p>
  </>
);

const PAGE_COMPONENTS: Record<SettingsPage, React.FC> = {
  appearance: AppearancePage,
  wallpaper: WallpaperPage,
  windows: WindowsPage,
  dock: DockPage,
  display: DisplayPage,
  sound: SoundPage,
  notifications: NotificationsPage,
  lock: LockPage,
  shortcuts: ShortcutsPage,
  about: AboutPage,
};

export interface SettingsProps {
  /** Page to show. */
  page?: SettingsPage;
  /** New for each request to open the app, also for one with the same page. */
  request?: unknown;
}

const Settings: React.FC<SettingsProps> = ({ page: requestedPage, request }) => {
  const [visits, setVisits] = useState<{ pages: SettingsPage[]; at: number }>({ pages: [requestedPage ?? 'appearance'], at: 0 });
  const [query, setQuery] = useState('');
  const [isListOpen, setIsListOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const page = visits.pages[visits.at];

  const goTo = useCallback((next: SettingsPage) => {
    setIsListOpen(false);
    setVisits(v => (v.pages[v.at] === next ? v : { pages: [...v.pages.slice(0, v.at + 1), next], at: v.at + 1 }));
  }, []);

  useEffect(() => {
    if (requestedPage) goTo(requestedPage);
  }, [requestedPage, request, goTo]);

  useEffect(() => {
    contentRef.current?.scrollTo(0, 0);
  }, [page]);

  useDismiss(isListOpen, () => setIsListOpen(false), sidebarRef);

  const q = query.trim().toLowerCase();
  const found = SETTINGS_PAGES.filter(p => !q || p.title.toLowerCase().includes(q) || p.keywords.includes(q));
  const Page = PAGE_COMPONENTS[page];

  return (
    <div className="settings-app">
      <nav className={`set-sidebar ${isListOpen ? 'is-open' : ''}`} aria-label="Settings pages" ref={sidebarRef}>
        <label className="set-search">
          <Icon name="search" size={16} />
          <input
            type="text"
            placeholder="Search settings"
            aria-label="Search settings"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && found[0]) goTo(found[0].id);
            }}
          />
        </label>
        <div className="set-pages">
          {found.map(({ id, title, icon }) => (
            <button
              key={id}
              type="button"
              className={id === page ? 'is-active' : ''}
              aria-current={id === page ? 'page' : undefined}
              onClick={() => goTo(id)}
            >
              <span><Icon name={icon} size={16} /></span>
              {title}
            </button>
          ))}
          {found.length === 0 && <p className="set-note">No results found</p>}
        </div>
      </nav>

      <main className="set-main">
        <header>
          <button type="button" className="set-list-button" aria-label="All pages" onClick={() => setIsListOpen(true)}>
            <Icon name="list" size={18} />
          </button>
          <span className="set-history">
            <button type="button" aria-label="Back" disabled={visits.at === 0} onClick={() => setVisits(v => ({ ...v, at: v.at - 1 }))}>
              <Icon name="back" size={18} />
            </button>
            <button
              type="button"
              aria-label="Forward"
              disabled={visits.at === visits.pages.length - 1}
              onClick={() => setVisits(v => ({ ...v, at: v.at + 1 }))}
            >
              <Icon name="forward" size={18} />
            </button>
          </span>
          <h2>{SETTINGS_PAGES.find(p => p.id === page)?.title}</h2>
        </header>
        <div className="set-content" ref={contentRef}>
          <Page />
        </div>
      </main>
    </div>
  );
};

export default Settings;
