import { accentContrast, isHexColor } from './accent';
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
