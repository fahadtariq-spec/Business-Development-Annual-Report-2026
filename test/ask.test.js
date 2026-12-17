// Offline test with a mocked Anthropic API: proves wiring, guards and knowledge building, NOT that your key works.
const assert = require('assert');
const ask = require('../api/ask');
let sent;
global.fetch = async (url, o) => { sent = { url, o, body: JSON.parse(o.body) }; return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: '165 quotations' }] }) }; };
const call = async (req) => { let out; const res = { setHeader() {}, status(c) { this.c = c; return this; }, json(b) { out = { c: this.c, b }; } }; await ask(req, res); return out; };
const base = { method: 'POST', headers: { host: 'x.vercel.app', origin: 'https://x.vercel.app', 'x-forwarded-for': '1.1.1.1' } };
(async () => {
  delete process.env.ANTHROPIC_API_KEY;
  let r = await call({ ...base, body: { q: 'hi' } }); assert.equal(r.c, 501); assert.match(r.b.error, /ANTHROPIC_API_KEY/);
  process.env.ANTHROPIC_API_KEY = 'test';
  r = await call({ method: 'GET', headers: {} }); assert.equal(r.c, 405);
  r = await call({ ...base, headers: { ...base.headers, origin: 'https://evil.example' }, body: { q: 'hi' } }); assert.equal(r.c, 403);
  r = await call({ ...base, body: { q: 'x'.repeat(501) } }); assert.equal(r.c, 400);
  r = await call({ ...base, body: { q: '  ' } }); assert.equal(r.c, 400);
  r = await call({ ...base, body: { q: 'how many proposals?', history: [{ q: 'a', a: 'b' }, 7, { q: 'c', a: 'd' }, { q: 'e', a: 'f' }, { q: 'g', a: 'h' }] } });
  assert.equal(r.c, 200); assert.equal(r.b.answer, '165 quotations');
  assert.equal(sent.o.headers['x-api-key'], 'test'); assert.equal(sent.body.messages.length, 7); assert.equal(sent.body.messages.at(-1).content, 'how many proposals?');
  assert.equal(sent.body.system[1].cache_control.type, 'ephemeral');
  const k = sent.body.system[1].text; assert.match(k, /CRM DEALS/); assert.match(k, /ZOHO BOOKS INVOICES/); assert.match(k, /QUOTATIONS/);
  for (const bad of ['PKR 300,000', '0.01327', 'SD=8000', 'Target and commission']) assert(!k.includes(bad), 'knowledge leaks ' + bad);
  global.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'bad key' } }) });
  r = await call({ ...base, body: { q: 'hi' } }); assert.equal(r.c, 502); assert.match(r.b.error, /401/);
  process.env.ASK_RATE_PER_10MIN = '2'; global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'ok' }] }) });
  const lim = { ...base, headers: { ...base.headers, 'x-forwarded-for': '9.9.9.9' }, body: { q: 'a' } };
  await call(lim); await call(lim); r = await call(lim); assert.equal(r.c, 429);
  console.log('ask tests passed');
})().catch(e => { console.error(e); process.exit(1); });
