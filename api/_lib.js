// Shared helpers for the live-data functions. No credentials live in this repo:
// everything comes from Vercel environment variables (see .env.example).
const need = (...names) => {
  const missing = names.filter(n => !process.env[n]);
  if (missing.length) { const e = new Error('Not configured: ' + missing.join(', ')); e.code = 'NOT_CONFIGURED'; throw e; }
};

const YEAR = Number(process.env.REPORT_YEAR || 2026);
const START = `${YEAR}-01-01`, END = `${YEAR}-12-31`;

async function json(url, opts = {}) {
  const r = await fetch(url, opts);
  const txt = await r.text();
  let body; try { body = JSON.parse(txt); } catch { body = { raw: txt.slice(0, 300) }; }
  if (!r.ok) { const e = new Error(`${new URL(url).host} ${r.status}: ${JSON.stringify(body).slice(0, 300)}`); e.status = r.status; throw e; }
  return body;
}

// ---- Zoho (Books + CRM share one OAuth client; data centre set by ZOHO_DC: com, eu, in, com.au, jp, ca)
const zdc = () => process.env.ZOHO_DC || 'com';
let zcache = { token: null, exp: 0 };
async function zohoToken() {
  need('ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REFRESH_TOKEN');
  if (zcache.token && Date.now() < zcache.exp) return zcache.token;
  const p = new URLSearchParams({ refresh_token: process.env.ZOHO_REFRESH_TOKEN, client_id: process.env.ZOHO_CLIENT_ID, client_secret: process.env.ZOHO_CLIENT_SECRET, grant_type: 'refresh_token' });
  const b = await json(`https://accounts.zoho.${zdc()}/oauth/v2/token`, { method: 'POST', body: p });
  if (!b.access_token) throw new Error('Zoho token refresh failed: ' + JSON.stringify(b).slice(0, 200));
  zcache = { token: b.access_token, exp: Date.now() + 50 * 60 * 1000 };
  return zcache.token;
}
const zhead = async () => ({ Authorization: 'Zoho-oauthtoken ' + await zohoToken() });
const booksBase = () => `https://www.zohoapis.${zdc()}/books/v3`;
const crmBase = () => `https://www.zohoapis.${zdc()}/crm/v6`;

async function coql(query) { // paged COQL: max 200 rows per call
  const out = [];
  for (let off = 0; off < 5000; off += 200) {
    const r = await fetch(`${crmBase()}/coql`, { method: 'POST', headers: { ...(await zhead()), 'Content-Type': 'application/json' }, body: JSON.stringify({ select_query: `${query} limit 200 offset ${off}` }) });
    if (r.status === 204) break;
    const b = await r.json();
    if (!r.ok) throw new Error('CRM COQL ' + r.status + ': ' + JSON.stringify(b).slice(0, 300));
    out.push(...(b.data || []));
    if (!b.info || !b.info.more_records) break;
  }
  return out;
}

// ---- Google Calendar
let gcache = { token: null, exp: 0 };
async function googleToken() {
  need('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN');
  if (gcache.token && Date.now() < gcache.exp) return gcache.token;
  const p = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, refresh_token: process.env.GOOGLE_REFRESH_TOKEN, grant_type: 'refresh_token' });
  const b = await json('https://oauth2.googleapis.com/token', { method: 'POST', body: p });
  gcache = { token: b.access_token, exp: Date.now() + 50 * 60 * 1000 };
  return gcache.token;
}

// ---- response wrapper: cache 5 min at the edge, never leak stack traces or secrets
function handler(fn) {
  return async (req, res) => {
    try {
      const data = await fn(req);
      res.setHeader('Cache-Control', 'private, max-age=0, s-maxage=300, stale-while-revalidate=600');
      res.status(200).json({ ...data, asOf: new Date().toISOString() });
    } catch (e) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(e.code === 'NOT_CONFIGURED' ? 503 : 502).json({ error: String(e.message || e).slice(0, 300) });
    }
  };
}

module.exports = { need, YEAR, START, END, json, zohoToken, zhead, booksBase, crmBase, coql, googleToken, handler };
