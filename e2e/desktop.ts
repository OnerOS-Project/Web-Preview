import { expect, test as base } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export { expect };

export const THEMES = ['Modern', 'Centered', 'Win95', 'WinXP', 'macOS', 'Ubuntu', 'OnerOS 2026'];
export const ONEROS = 6;
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

export class Desktop {
  constructor(readonly page: Page) {}

  get activeWindow(): Locator {
    return this.page.locator('.window.active');
  }

  /** Load the page with these preferences; without login and welcome window unless asked for. */
  async start(theme = ONEROS, preferences: Record<string, unknown> = {}) {
    await this.page.goto('/');
    await this.page.evaluate(([id, prefs]) => {
      localStorage.setItem('os_theme', String(id));
      localStorage.setItem('os_desktop_preferences', JSON.stringify(prefs));
    }, [theme, { loginAtStart: false, welcomeAtStart: false, ...preferences }] as const);
    await this.page.reload();
    await this.page.waitForSelector('#os-taskbar');
  }

  async open(app: string) {
    const windows = this.page.locator('.window');
    const count = await windows.count();
    await this.page.evaluate(id => window.dispatchEvent(new CustomEvent('os:app_run', { detail: { app: id } })), app);
    await expect(windows).toHaveCount(count + 1);
    await expect(this.page.locator('.window--opening')).toHaveCount(0);
  }

  async box(target: Locator = this.activeWindow) {
    const box = await target.boundingBox();
    if (!box) throw new Error('The element is not visible');
    return box;
  }

  /** Wait for the 200 ms transition of a snapped window. */
  async settle() {
    await this.activeWindow.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  }
}

/** Pages of other sites are replaced, and any error in the console fails the test. */
export const test = base.extend<{ desktop: Desktop }>({
  desktop: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route(url => url.hostname !== 'localhost', route =>
      route.fulfill({ contentType: 'text/html', body: 'external page' }));
    await use(new Desktop(page));
    expect(errors).toEqual([]);
  },
});
