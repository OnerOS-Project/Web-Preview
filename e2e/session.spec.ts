import { expect, test } from './desktop';

const FIRST_START = { loginAtStart: true, welcomeAtStart: true };

test('three squares take turns on the loading screen', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
  const squares = page.locator('.os-loader-squares span');
  await expect(squares).toHaveCount(3);
  await expect(squares.first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const delays = await squares.evaluateAll(all => all.map(e => getComputedStyle(e).animationDelay));
  expect(new Set(delays).size).toBe(3);
});

test('login comes first, then the welcome window', async ({ desktop, page }) => {
  await desktop.start(undefined, FIRST_START);
  await expect(page.getByRole('dialog', { name: 'Log in' })).toBeVisible();
  await expect(page.locator('.welcome-app')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.locator('.de-lock')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Welcome to OnerOS (Web Preview)' })).toBeVisible();
  await expect(page.locator('.welcome-app')).toContainText('may be out of date');
  await expect(page.getByRole('link', { name: 'Download or build' }))
    .toHaveAttribute('href', 'https://github.com/OnerOS-Project/OnerOS-DE#installation');

  await page.getByLabel('Show at startup').uncheck();
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.locator('.de-lock')).toHaveCount(0);
  await expect(page.locator('.window')).toHaveCount(0);
});

test('the demo password protects login', async ({ desktop, page }) => {
  await desktop.start(undefined, { loginAtStart: true, askPassword: true });
  await page.mouse.click(5, 5);
  await expect(page.locator('.de-lock')).toContainText('Demo password: oneros');
  await page.getByLabel('Password').fill('wrong');
  await page.keyboard.press('Enter');
  await expect(page.locator('.de-lock')).toContainText('Wrong password');
  await page.getByLabel('Password').fill('oneros');
  await page.keyboard.press('Enter');
  await expect(page.locator('.de-lock')).toHaveCount(0);
});

test('the lock shortcut', async ({ desktop, page }) => {
  await desktop.start();
  await page.keyboard.press('Control+Alt+l');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.locator('.de-lock')).toHaveCount(0);
});

test('the clock keeps its distance from the card in landscape', async ({ desktop, page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await desktop.start(undefined, { loginAtStart: true });
  const time = await desktop.box(page.locator('.de-lock-time'));
  const card = await desktop.box(page.locator('.de-lock-card'));
  expect(card.y - (time.y + time.height)).toBeGreaterThanOrEqual(28);
  expect(card.y + card.height).toBeLessThanOrEqual(390);
});
