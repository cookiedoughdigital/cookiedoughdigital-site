// CD-261119-4 / CD-261124-1 Chip chat bubble: single source of truth.
// CHIP_WIDGET_ID = PayMeGPT agent "Chip" (public widget id, not a secret).
// CHIP_EXCLUDE: routes that never render the bubble. GO-DARK: set CHIP_ENABLED = false.
export const CHIP_ENABLED = true;
export const CHIP_WIDGET_ID = '47882242';
export const CHIP_EXCLUDE = ['/services/chatbots/', '/contact/']; // chatbots: inline Chip (no double bot); contact: page has its own form (CD-261124-1 D6, launcher overlapped fields on mobile)

export function showChip(pathname, base = '/') {
  if (!CHIP_ENABLED) return false;
  const b = base.replace(/\/$/, '');
  let p = b && pathname.startsWith(b) ? pathname.slice(b.length) : pathname;
  p = '/' + p.replace(/^\/+|\/+$/g, '');
  return !CHIP_EXCLUDE.some((r) => '/' + r.replace(/^\/+|\/+$/g, '') === p);
}

// CLD-14 Chip v2 (self-built) settings. Both are public URLs, not secrets.
// CHIP_V2_ENDPOINT: the Apps Script web app that answers chat messages (ends in /exec).
export const CHIP_V2_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzhczp-wAvJT5yhEx4hh0Wg8czQhTPGmOgrjgRjvu6osDI3n27gwCUWHj0tC9i-9Oq8/exec';
// CHIP_V2_BOOKING_URL: Gary's Google Calendar booking page for the free 60-minute call.
export const CHIP_V2_BOOKING_URL = 'https://calendar.app.google/Sv2b2Bz3z3jSpQEP7';
