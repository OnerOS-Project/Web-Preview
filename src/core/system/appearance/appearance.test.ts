import { readFileSync } from 'fs';
import { accentContrast, isHexColor } from './accent';
import { faviconSvg } from './favicon';
import { setTheme } from './appearance';
import { THEMES, getNextThemeId, getThemeById, validateThemeId } from './themeRegistry';

test('OnerOS 2026 is the fallback and the only theme with a top panel', () => {
  expect(validateThemeId(99)).toBe(6);
  expect(getThemeById(99).id).toBe(6);
  expect(THEMES.filter(t => t.showTopBar).map(t => t.id)).toEqual([6]);
});

test('cycling visits every theme and comes back', () => {
  const visited = new Set<number>();
  let id = 0;
  THEMES.forEach(() => { visited.add(id); id = getNextThemeId(id); });
  expect(visited.size).toBe(THEMES.length);
  expect(id).toBe(0);
});

test.each([
  ['#47b895', '#181818'],
  ['#000080', '#ffffff'],
  ['#ffffff', '#181818'],
])('text on %s is %s', (accent, text) => {
  expect(accentContrast(accent)).toBe(text);
});

test('only full hex colours are accepted', () => {
  expect(isHexColor('#47B895')).toBe(true);
  expect(['47b895', '#fff', 'navy', '#47b89g'].some(isHexColor)).toBe(false);
});

test('public/favicon.svg is the tab icon in the default green', () => {
  expect(readFileSync('public/favicon.svg', 'utf8')).toBe(faviconSvg('#47b895'));
});

test('the tab icon follows the accent of the theme', () => {
  document.head.innerHTML = '<link rel="icon" type="image/svg+xml" href="/favicon.svg">';
  setTheme(5);
  expect(decodeURIComponent(document.querySelector('link')!.href)).toContain('stroke="#e95420"');
  setTheme(6);
  expect(decodeURIComponent(document.querySelector('link')!.href)).toContain('stroke="#47b895"');
});

test('only a dark accent gets a lighter icon for dark browsers', () => {
  expect(faviconSvg('#000080')).toContain('prefers-color-scheme: dark');
  expect(faviconSvg('#47b895')).not.toContain('prefers-color-scheme');
});
