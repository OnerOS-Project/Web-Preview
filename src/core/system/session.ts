/**
 * Session actions: lock, reload and power off.
 * The desktop listens to these events, so any app can ask for them.
 */

export const lockScreen = () => window.dispatchEvent(new CustomEvent('os:lock'));

export const powerOff = () => window.dispatchEvent(new CustomEvent('os:power_off'));

/** Close all windows and start the desktop again, without reloading the page. */
export function reloadDesktop(): void {
  window.dispatchEvent(new CustomEvent('os:reload'));
  setTimeout(() => window.dispatchEvent(new CustomEvent('os:reload_complete')), 900);
}

export const restart = () => window.location.reload();

export const openApp = (app: string, args?: Record<string, unknown>) =>
  window.dispatchEvent(new CustomEvent('os:app_run', { detail: { app, args } }));
