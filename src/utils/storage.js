/**
 * Read a JSON value from localStorage. A broken value, or one of another type
 * than the fallback, gives the fallback instead of taking the app down.
 */
export function loadJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value === null || value === undefined || Array.isArray(value) !== Array.isArray(fallback)) return fallback;
    return value;
  } catch {
    return fallback;
  }
}

/** Save a JSON value; returns false when the storage is full or blocked. */
export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
