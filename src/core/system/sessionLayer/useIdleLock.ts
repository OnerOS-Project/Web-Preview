import { useEffect } from 'react';
import { lockScreen } from '../session';

/** Lock after the given number of minutes without input; 0 turns it off. */
export function useIdleLock(minutes: number, enabled: boolean): void {
  useEffect(() => {
    if (!enabled || minutes <= 0) return;
    let timer: ReturnType<typeof setTimeout>;
    const restartTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Someone who uses a web app in a frame sends no events to this page.
        if (document.activeElement?.tagName === 'IFRAME' && document.hasFocus()) restartTimer();
        else lockScreen();
      }, minutes * 60000);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'];
    restartTimer();
    events.forEach(name => window.addEventListener(name, restartTimer, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach(name => window.removeEventListener(name, restartTimer));
    };
  }, [minutes, enabled]);
}
