import { clampBounds, getSnapBounds, getSnapMode, getWindowRect, isMobile, measureWorkArea } from './workArea';
import { createWindowData } from './windowManager.utils';

const setScreen = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
};

beforeEach(() => {
  localStorage.clear();
  setScreen(1280, 800);
});

describe('work area', () => {
  test('lies between the panel and the dock in OnerOS 2026', () => {
    expect(measureWorkArea()).toEqual({ left: 0, top: 40, width: 1280, height: 702 });
  });

  test.each([
    [1280, 800, false],
    [768, 1024, true],
    [390, 844, true],
    [844, 390, true],
  ])('%i x %i: phone is %s', (width, height, expected) => {
    setScreen(width, height);
    expect(isMobile()).toBe(expected);
  });
});

describe('snapping', () => {
  const area = { left: 0, top: 40, width: 1280, height: 702 };

  test('keeps the 8 pixel gaps of OnerOS DE', () => {
    expect(getSnapBounds('left', area)).toEqual({ left: 8, top: 48, width: 628, height: 686 });
    expect(getSnapBounds('right', area)).toEqual({ left: 644, top: 48, width: 628, height: 686 });
    const upper = getSnapBounds('top-left', area)!;
    const lower = getSnapBounds('bottom-left', area)!;
    expect(lower.top - (upper.top + upper.height)).toBe(8);
    expect(lower.top + lower.height).toBe(734);
  });

  test('has no gaps in the classic themes', () => {
    localStorage.setItem('os_theme', '2');
    expect(getSnapBounds('left', area)).toEqual({ left: 0, top: 40, width: 640, height: 702 });
  });

  test('maximized fills the area and floating has no snap bounds', () => {
    expect(getSnapBounds('maximized', area)).toEqual(area);
    expect(getSnapBounds('floating', area)).toBeNull();
  });

  test.each([
    [0, 400, 'left'],
    [1279, 400, 'right'],
    [0, 50, 'top-left'],
    [1279, 730, 'bottom-right'],
    [600, 41, 'maximized'],
    [600, 400, null],
  ])('pointer at %i, %i gives %s', (x, y, mode) => {
    expect(getSnapMode(x, y, area)).toBe(mode);
  });
});

describe('window places', () => {
  const area = { left: 0, top: 40, width: 1280, height: 702 };

  test('the title bar always stays within reach', () => {
    const size = { width: 700, height: 500 };
    expect(clampBounds({ left: -5000, top: -5000, ...size }, area)).toEqual({ left: -620, top: 40, ...size });
    expect(clampBounds({ left: 5000, top: 5000, ...size }, area)).toEqual({ left: 1200, top: 702, ...size });
  });

  test('new windows cascade and stay inside the area', () => {
    const first = createWindowData('devzone', area, 0, 1);
    const second = createWindowData('devzone', area, 1, 1);
    expect(second.bounds.left - first.bounds.left).toBe(32);
    for (let index = 0; index < 12; index++) {
      const { bounds } = createWindowData('settings', area, index, 1);
      expect(bounds.left + bounds.width).toBeLessThanOrEqual(1280);
      expect(bounds.top + bounds.height).toBeLessThanOrEqual(742);
    }
  });

  test('on phones a window fills the area', () => {
    setScreen(390, 844);
    const phone = measureWorkArea();
    expect(getWindowRect(createWindowData('devzone', phone, 0, 1), phone)).toEqual(phone);
  });
});
