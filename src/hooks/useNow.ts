import { useEffect, useState } from 'react';

/**
 * The current time. Wakes up exactly when the shown value changes, so a clock
 * without seconds does not render sixty times a minute.
 */
export function useNow(unit: 'second' | 'minute' = 'minute'): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const length = unit === 'second' ? 1000 : 60000;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, length - (Date.now() % length) + 10);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [unit]);

  return now;
}
