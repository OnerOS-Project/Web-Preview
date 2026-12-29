import { DEFAULT_PINNED_APPS, loadPinnedApps, pinApp, unpinApp } from './taskbarPreferences';

const KEY = 'os_desktop_preferences';

/** The preferences are read once, when the module loads. */
const loadModule = (stored?: string) => {
  if (stored !== undefined) localStorage.setItem(KEY, stored);
  let module!: typeof import('./desktopPreferences');
  jest.isolateModules(() => { module = require('./desktopPreferences'); });
  return module;
};

beforeEach(() => {
  localStorage.clear();
  document.body.className = '';
});

describe('desktop preferences', () => {
  test('login and welcome are on, the demo password is off', () => {
    const { getPreferences } = loadModule();
    expect(getPreferences()).toMatchObject({ loginAtStart: true, welcomeAtStart: true, askPassword: false });
  });

  test('broken storage gives the defaults', () => {
    const { getPreferences, DEFAULT_PREFERENCES } = loadModule('{oops');
    expect(getPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  test('values of the wrong type and unknown keys are dropped', () => {
    const { getPreferences } = loadModule(JSON.stringify({ volume: 'loud', quickLaunch: 3, lockAfter: 10, other: 1 }));
    expect(getPreferences()).toMatchObject({ volume: 50, lockAfter: 10 });
    expect(getPreferences().quickLaunch).toHaveLength(3);
    expect(getPreferences()).not.toHaveProperty('other');
  });

  test('changes are saved and put on the body', () => {
    const { setPreferences } = loadModule();
    setPreferences({ frames: 'small', style: 'opaque' });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ frames: 'small', style: 'opaque' });
    expect(document.body).toHaveClass('fv-frames-small', 'fv-opaque');
    expect(document.body).not.toHaveClass('fv-frames-large');
  });
});

describe('pinned apps', () => {
  test('pin and unpin', () => {
    expect(loadPinnedApps()).toEqual(DEFAULT_PINNED_APPS);
    expect(pinApp('kdialer')).toEqual([...DEFAULT_PINNED_APPS, 'kdialer']);
    pinApp('kdialer');
    expect(loadPinnedApps().filter(id => id === 'kdialer')).toHaveLength(1);
    unpinApp('kdialer');
    expect(loadPinnedApps()).toEqual(DEFAULT_PINNED_APPS);
  });

  test('unknown apps are ignored, and an empty list stays empty', () => {
    expect(pinApp('nothing')).toEqual(DEFAULT_PINNED_APPS);
    localStorage.setItem('os_pinned_apps', '["google","gone","google"]');
    expect(loadPinnedApps()).toEqual(['google']);
    localStorage.setItem('os_pinned_apps', '[]');
    expect(loadPinnedApps()).toEqual([]);
  });
});
