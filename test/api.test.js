// Offline tests with a mocked fetch: they prove the maths and wiring, NOT that your credentials work.
const assert = require('assert');
process.env.ZOHO_CLIENT_ID = 'x'; process.env.ZOHO_CLIENT_SECRET = 'x'; process.env.ZOHO_REFRESH_TOKEN = 'x'; process.env.ZOHO_BOOKS_ORG_ID = '1';
process.env.GOOGLE_CLIENT_ID = 'x'; process.env.GOOGLE_CLIENT_SECRET = 'x'; process.env.GOOGLE_REFRESH_TOKEN = 'x';
process.env.ASANA_PAT = 'x'; process.env.ASANA_WORKSPACE_GID = '9';
const ok = b => ({ ok: true, status: 200, text: async () => JSON.stringify(b), json: async () => b });
global.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.includes('accounts.zoho')) return ok({ access_token: 't' });
  if (url.includes('oauth2.googleapis')) return ok({ access_token: 'g' });
  if (url.includes('/books/v3/invoices')) return ok({ invoices: [
    { date: '2026-01-05', status: 'paid', total: 1050, sub_total: 1000, balance: 0 },
    { date: '2026-02-05', status: 'overdue', total: 525, sub_total: 500, balance: 525 },
    { date: '2026-02-06', status: 'sent', total: 2000, sub_total: 2000, balance: 2000 },   // VAT-exempt
    { date: '2026-03-01', status: 'draft', total: 105, sub_total: 100, balance: 105 }], page_context: { has_more_page: false } });
  if (url.endsWith('/coql')) {
    const q = JSON.parse(o.body).select_query;
    return ok(q.includes('from Deals') ? { data: [{ Stage: 'Closed Won', Amount: 100 }, { Stage: 'Closed Lost', Amount: 50 }, { Stage: 'Negotiation/Review', Amount: 70 }], info: { more_records: false } }
      : { data: [{ Lead_Source: 'Meta', Lead_Status: 'Lead' }, { Lead_Source: null, Lead_Status: null }], info: { more_records: false } });
  }
  if (url.includes('googleapis.com/calendar')) return ok({ items: [
    { summary: 'Dubai Data x Mystic (Presentation)', status: 'confirmed', start: { dateTime: 'x' }, hangoutLink: 'https://meet.google.com/a' },
    { summary: 'Daily Sales Discussion Meeting', status: 'confirmed', start: { dateTime: 'x' }, location: 'Office' },
    { summary: 'Cancelled', status: 'cancelled', start: { dateTime: 'x' } },
    { summary: 'All day', status: 'confirmed', start: { date: '2026-01-01' } },
    { summary: 'Hobbeeme x Mystic', status: 'confirmed', start: { dateTime: 'x' } }] });
  if (url.includes('app.asana.com')) return ok({ data: [{ due_on: '2026-03-01', completed: true }, { due_on: '2026-03-02', completed: false }, { due_on: '2025-12-30', completed: true }, { due_on: null, completed: false }] });
  throw new Error('unmocked ' + url);
};
const call = async (name) => { let out; const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(b) { out = { c: this.c, b }; } }; await require('../api/' + name)({}, res); return out; };
(async () => {
  let r = await call('books'); assert.equal(r.c, 200); assert.equal(r.b.exTotal, 3500); assert.equal(r.b.owed, 2525); assert.equal(r.b.owedCount, 2); assert.equal(r.b.invoices, 3); assert.equal(r.b.byMonth[1], 2500);
  r = await call('crm'); assert.equal(r.b.deals, 3); assert.equal(r.b.won, 1); assert.equal(r.b.open, 1); assert.equal(r.b.openValue, 70); assert.equal(r.b.leads, 2); assert.equal(r.b.bySource['Source blank'], 1);
  r = await call('calendar'); assert.equal(r.b.total, 3); assert.equal(r.b.online, 1); assert.equal(r.b.physical, 1); assert.equal(r.b.modeUnknown, 1); assert.equal(r.b.byPurpose['Presentation'], 1); assert.equal(r.b.byPurpose['Internal & team'], 1);
  r = await call('asana'); assert.equal(r.b.total, 2); assert.equal(r.b.completed, 1); assert.equal(r.b.open, 1);
  delete process.env.ASANA_PAT; r = await call('asana'); assert.equal(r.c, 503); assert.match(r.b.error, /Not configured/);
  console.log('api tests passed');
})().catch(e => { console.error(e); process.exit(1); });
