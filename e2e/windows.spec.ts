import { ONEROS, THEMES, expect, test } from './desktop';

THEMES.forEach((name, theme) => {
  test(`${name}: a dragged window follows the pointer, also after an edge held it back`, async ({ desktop, page }) => {
    await desktop.start(theme);
    await desktop.open('devzone');
    await desktop.open('linuxmode');
    const before = await desktop.box();
    const grip = { x: before.width / 2 - 60, y: 12 };
    await page.mouse.move(before.x + grip.x, before.y + grip.y);
    await page.mouse.down();
    for (const [x, y] of [[500, 2], [2, 400], [640, 799], [1279, 500], [700, 300]]) {
      await page.mouse.move(x, y, { steps: 4 });
    }
    const during = await desktop.box();
    expect(during.x + grip.x).toBeCloseTo(700, 0);
    expect(during.y + grip.y).toBeCloseTo(300, 0);
    await page.mouse.up();
    await desktop.settle();
    expect(await desktop.box()).toEqual(during);
  });

  test(`${name}: one box draws the frame`, async ({ desktop, page }) => {
    await desktop.start(theme);
    await desktop.open('devzone');
    const frame = await page.locator('.window').evaluate(outer => {
      const inner = outer.querySelector('.border-window')!;
      const size = (e: Element) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height];
      return {
        sameSize: String(size(outer)) === String(size(inner)),
        sameCorners: getComputedStyle(outer).borderRadius === getComputedStyle(inner).borderRadius,
        outerColor: getComputedStyle(outer).backgroundColor,
      };
    });
    expect(frame).toEqual({ sameSize: true, sameCorners: true, outerColor: 'rgba(0, 0, 0, 0)' });
  });
});

// Numbers of crates/oneros-wm/src/frame.rs in OnerOS DE.
for (const [frames, line, title] of [['large', 2, 32], ['small', 1, 24], ['none', 0, 32]] as const) {
  test(`${frames} frames have the sizes of oneros-wm`, async ({ desktop }) => {
    await desktop.start(ONEROS, { frames });
    await desktop.open('linuxmode');
    const win = await desktop.box();
    const bar = await desktop.box(desktop.activeWindow.locator('.draggable-window'));
    const close = await desktop.box(desktop.activeWindow.locator('.action-close'));
    const button = title - 4;
    expect(bar.x - win.x).toBe(line);
    expect(bar.y + bar.height - win.y).toBe(title);
    expect(close).toEqual({ x: win.x + win.width - 6 - button, y: win.y + 2, width: button, height: button });
    await expect(desktop.activeWindow).toHaveCSS('box-shadow', 'none');
    await expect(desktop.activeWindow.locator('.draggable-window')).toHaveCSS('background-color', 'rgb(34, 37, 45)');
  });
}

test('snapping to an edge, back to the old size, and maximizing', async ({ desktop, page }) => {
  await desktop.start();
  await desktop.open('linuxmode');
  const free = await desktop.box();
  const dragTo = async (x: number, y: number) => {
    const { x: left, y: top } = await desktop.box();
    await page.mouse.move(left + 200, top + 12);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 8 });
    await page.mouse.up();
    await desktop.settle();
  };
  await dragTo(1, 400);
  expect(await desktop.box()).toEqual({ x: 8, y: 48, width: 628, height: 686 });
  await dragTo(600, 300);
  expect(await desktop.box()).toMatchObject({ width: free.width, height: free.height });
  await desktop.activeWindow.locator('.action-maximize').click();
  await desktop.settle();
  expect(await desktop.box()).toEqual({ x: 0, y: 40, width: 1280, height: 702 });
});

test('resizing, minimizing and closing', async ({ desktop, page }) => {
  await desktop.start();
  await desktop.open('devzone');
  const before = await desktop.box();
  await page.mouse.move(before.x + before.width - 4, before.y + before.height - 4);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width + 60, before.y + before.height - 60, { steps: 8 });
  await page.mouse.up();
  expect((await desktop.box()).width).toBeGreaterThan(before.width + 40);

  const button = page.locator('.fv-taskbar-app[aria-label="DevZone"]');
  await desktop.activeWindow.locator('.action-minimize').click();
  await expect(page.locator('.window')).toBeHidden();
  await button.click();
  await expect(page.locator('.window')).toBeVisible();
  await desktop.activeWindow.locator('.action-close').click();
  await expect(page.locator('.window')).toHaveCount(0);
});

test('workspaces have their own windows', async ({ desktop, page }) => {
  await desktop.start();
  await desktop.open('devzone');
  await page.getByLabel('Workspace 2').click();
  await expect(page.locator('.window')).toBeHidden();
  await page.getByLabel('Workspace 1').click();
  await expect(page.locator('.window')).toBeVisible();
});
