import { loadJSON, saveJSON } from './storage';
import { copyText } from './clipboard';
import { systemAlert } from '../components/SystemAlert';

jest.mock('../components/SystemAlert', () => ({ systemAlert: jest.fn() }));

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  test('saves and loads', () => {
    expect(saveJSON('k', [1, 2])).toBe(true);
    expect(loadJSON('k', [])).toEqual([1, 2]);
  });

  test('missing, broken and mistyped values give the fallback', () => {
    expect(loadJSON('none', ['x'])).toEqual(['x']);
    localStorage.setItem('k', '{broken');
    expect(loadJSON('k', [])).toEqual([]);
    localStorage.setItem('k', '{"a":1}');
    expect(loadJSON('k', [])).toEqual([]);
  });

  test('a full storage is reported', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    expect(saveJSON('k', 1)).toBe(false);
    setItem.mockRestore();
  });
});

describe('clipboard', () => {
  const setClipboard = writeText => Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

  test('copies and says so', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    setClipboard(writeText);
    await expect(copyText('hey')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('hey');
    expect(systemAlert).toHaveBeenCalledWith(expect.any(String), 'success');
  });

  test('nothing to copy or no access gives a warning', async () => {
    setClipboard(() => Promise.reject(new Error('denied')));
    await expect(copyText('')).resolves.toBe(false);
    await expect(copyText('hey')).resolves.toBe(false);
    expect(systemAlert).toHaveBeenCalledTimes(2);
    expect(systemAlert).toHaveBeenLastCalledWith(expect.any(String), 'warning');
  });
});
