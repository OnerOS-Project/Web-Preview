import { accentContrast, shiftLightness } from './accent';

/**
 * Icon of the browser tab: "OS" in the accent colour, without a background. The
 * whole logo, public/logo.svg, also says "Oner", which nobody could read at this size.
 * A dark accent gets a lighter shade where the browser itself is dark.
 */
export const faviconSvg = (accent: string): string =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
  (accentContrast(accent) === '#ffffff'
    ? `<style>@media (prefers-color-scheme: dark) { g { stroke: ${shiftLightness(accent, 40)} } }</style>`
    : '') +
  `<g fill="none" stroke="${accent}" stroke-width="8"><rect x="5" y="14" width="19" height="36" rx="9.5"/>` +
  '<path d="M62 14H46a9 9 0 0 0 0 18h4a9 9 0 0 1 0 18H33"/></g></svg>\n';

/** Browsers without SVG icons keep the green favicon.ico. */
export function updateFavicon(accent: string): void {
  document.querySelector('link[rel="icon"][type="image/svg+xml"]')
    ?.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(faviconSvg(accent))}`);
}
