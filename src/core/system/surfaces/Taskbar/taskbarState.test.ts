import { deriveTaskbarItems, getNextWindow } from './taskbarState';
import type { WindowData } from '../../../windowManager/Window/window.types';

const win = (id: string, appId: string, more: Partial<WindowData> = {}): WindowData => ({
  id, appId, title: appId, workspace: 1, layoutMode: 'floating',
  size: { width: 1, height: 1 }, bounds: { left: 0, top: 0, width: 1, height: 1 }, ...more,
});

test('the dock has one button per app, pinned ones first', () => {
  const windows = [win('a', 'devzone'), win('b', 'devzone'), win('c', 'google')];
  const items = deriveTaskbarItems(windows, ['google', 'bing'], 'b', true);
  expect(items.map(i => [i.appId, i.windows.length, i.isFocused])).toEqual([
    ['google', 1, false], ['bing', 0, false], ['devzone', 2, true],
  ]);
});

test('a classic taskbar has one button per window', () => {
  const windows = [win('a', 'devzone'), win('b', 'devzone'), win('c', 'google')];
  const items = deriveTaskbarItems(windows, ['google', 'bing'], 'a', false);
  expect(items.map(i => i.key)).toEqual(['bing', 'a', 'b', 'c']);
});

test('closing windows are left out', () => {
  expect(deriveTaskbarItems([win('a', 'devzone', { isClosing: true })], [], null, true)).toEqual([]);
});

test('a click goes to the last used window, then to the next one', () => {
  const windows = [win('a', 'devzone', { zIndex: 5 }), win('b', 'devzone', { zIndex: 9, isMinimized: true })];
  const [item] = deriveTaskbarItems(windows, [], null, true);
  expect(getNextWindow(item, null)?.id).toBe('a');
  expect(getNextWindow(item, 'a')?.id).toBe('b');
  expect(getNextWindow({ ...item, windows: [] }, null)).toBeUndefined();
});
