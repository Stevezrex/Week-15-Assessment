// Assessor sign out: ends the signed session cookie on this browser.
import { handle, json, clearCookie } from '../lib/http.mjs';

export const config = { path: '/api/assessor-logout', method: 'POST' };

export default handle('POST', async () => json(200, { ok: true }, { 'set-cookie': clearCookie() }));
