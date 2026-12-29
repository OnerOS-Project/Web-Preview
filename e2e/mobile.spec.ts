import { PHONE, THEMES, expect, test } from './desktop';

test.use(PHONE);

THEMES.forEach((name, theme) => {
  test(`${name}: windows and taskbar fit on a phone`, async ({ desktop, page }) => {
    await desktop.start(theme);
    for (const app of ['settings', 'devzone', 'kdialer', 'mplayer']) await desktop.open(app);

    const win = await desktop.box();
    expect([win.x, win.width]).toEqual([0, 390]);
    await expect(desktop.activeWindow.locator('.action-maximize')).toBeHidden();
    await expect(desktop.activeWindow.locator('.action-close')).toBeVisible();

    // The apps scroll between the menu and the clock and never cover them.
    const list = await desktop.box(page.locator('.fv-taskbar-center'));
    const menu = await desktop.box(page.locator('.fv-taskbar-menu'));
    const right = await desktop.box(page.locator('.fv-taskbar-right'));
    expect(list.x).toBeGreaterThanOrEqual(menu.x + menu.width);
    expect(list.x + list.width).toBeLessThanOrEqual(right.x + 1);
    const focused = await desktop.box(page.locator('.fv-taskbar-app--focused'));
    expect(focused.x).toBeGreaterThanOrEqual(list.x - 1);
    expect(focused.x + focused.width).toBeLessThanOrEqual(list.x + list.width + 1);

    const left = page.getByRole('button', { name: 'Scroll apps left' });
    await expect(async () => {
      if (await left.isVisible()) await left.click();
      await expect(left).toHaveCount(0, { timeout: 600 });
    }).toPass();
    await expect(page.getByRole('button', { name: 'Scroll apps right' })).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});
