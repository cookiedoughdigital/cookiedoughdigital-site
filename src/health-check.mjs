// CD-261227-1 Site Health Check: single source of truth for the form backend.
// HEALTH_CHECK_ENDPOINT: the launch Apps Script web app URL that receives form posts (ends in /exec).
// It is a public URL, not a secret. Leave it EMPTY until the live deployment exists.
// PRE-MERGE CHECK: before PR #27 is merged, this value must be the live /exec URL.
//   node scripts/check-health-check-endpoint.mjs   (exits 1 while it is empty or not an Apps Script /exec URL)
// While it is empty, the form tells visitors the check is not available and sends nothing.
// Local staging: serve the page from 127.0.0.1 or localhost and add ?endpoint=http://127.0.0.1:<port> to use the mock.
export const HEALTH_CHECK_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxSQEkSiYr7JD5pDPP2fkCKEi_XKxMHFlNej6s6V5y27JUO5W0sr3ryCwhPo-HmNjt_HQ/exec';
