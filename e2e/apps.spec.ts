import { expect, test } from './desktop';

test('DevZone encodes and decodes Base64 with Unicode', async ({ desktop }) => {
  await desktop.start();
  await desktop.open('devzone');
  const app = desktop.activeWindow;
  await app.getByRole('button', { name: 'Base64' }).click();
  await app.locator('textarea').first().fill('Zażółć 😀');
  await app.getByRole('button', { name: 'Encode' }).click();
  await expect(app.locator('.devzone-output')).toHaveValue(Buffer.from('Zażółć 😀').toString('base64'));
});

test('the terminal runs commands and closes its own window', async ({ desktop, page }) => {
  await desktop.start();
  await desktop.open('devzone');
  await desktop.open('linuxmode');
  const input = page.locator('.terminal-input');
  await input.fill('pwd');
  await input.press('Enter');
  await input.fill('exit');
  await input.press('Enter');
  await expect(input).toHaveCount(0);
  await expect(page.locator('.window')).toHaveCount(1);
});

test('MPlayer goes to the next track', async ({ desktop }) => {
  await desktop.start();
  await desktop.open('mplayer');
  const app = desktop.activeWindow;
  const title = app.locator('.track-info h3');
  await app.locator('.play-btn').click();
  await expect(app.locator('.time-current')).not.toHaveText('0:00');
  const first = await title.textContent();
  await app.locator('.seek-bar').fill('224');
  await expect(title).not.toHaveText(first!);
});

test('the start menu finds and opens an app', async ({ desktop, page }) => {
  await desktop.start();
  await page.locator('.fv-taskbar-menu').click();
  await page.locator('.fv-startmenu-search-input').fill('kdial');
  await page.keyboard.press('Enter');
  await expect(desktop.activeWindow.locator('.phone-input')).toBeVisible();
});

test('settings change the theme and keep it after a reload', async ({ desktop, page }) => {
  await desktop.start();
  await desktop.open('settings');
  await desktop.activeWindow.locator('.set-theme', { hasText: 'Win95' }).click();
  await expect(page.locator('body')).toHaveClass(/win95-mode/);
  await page.reload();
  await expect(page.locator('#os-taskbar')).toHaveClass(/win95-theme/);
});
