import { systemAlert } from '../components/SystemAlert';

/** Copy text and tell the user how it went. Resolves to true on success. */
export async function copyText(text) {
  if (!text) {
    systemAlert('There is nothing to copy', 'warning');
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    systemAlert('Copied to clipboard!', 'success');
    return true;
  } catch {
    systemAlert('The browser did not allow access to the clipboard', 'warning');
    return false;
  }
}
