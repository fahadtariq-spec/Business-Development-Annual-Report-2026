// Google Calendar: meetings this year, split by purpose (same keyword rules as the report) and by mode (online / in person).
const { START, END, YEAR, googleToken, json, handler } = require('./_lib');

const RULES = [['Interview & recruitment', /interview|recruit/], ['Upselling & growth', /upselling|upsell|cross.?sell/],
  ['Internal & team', /^uae discussion|daily sales|internal|agm|annual dinner|celebration|training|team meet|reconciliation|ai adoption|compliance|legal|just chill|mystic google ads/],
  ['Presentation', /presentation|proposal review|pitch/], ['Discovery & introduction', /discovery|introduct|intro |services identification|demo/],
  ['Brief & onboarding', /brief|on-?boarding|kick ?off|kickoff/], ['Agreement & commercial', /agreement|finalization|finalisation|commercial|negotiat|payment/], ['Event', /event|wetex|exhibition|expo/]];
const purpose = t => { const s = (t || '').toLowerCase().trim(); for (const [k, r] of RULES) if (r.test(s)) return k; return / x /.test(s) ? 'Client meeting (purpose not in title)' : 'Other / unlabelled'; };
const ONLINE = /zoom\.us|meet\.google|teams\.microsoft|webex|whereby|skype/i;
function mode(e) {
  const txt = [e.location, e.description, e.hangoutLink].filter(Boolean).join(' ');
  if (e.hangoutLink || e.conferenceData || ONLINE.test(txt)) return 'online';
  if (e.location && !/^https?:/i.test(e.location.trim())) return 'physical';
  return 'unknown';
}
function summarise(events) {
  const ev = events.filter(e => e.status !== 'cancelled' && e.start && e.start.dateTime);
  const byPurpose = {}, m = { online: 0, physical: 0, unknown: 0 };
  for (const e of ev) { const p = purpose(e.summary); byPurpose[p] = (byPurpose[p] || 0) + 1; m[mode(e)]++; }
  return { total: ev.length, online: m.online, physical: m.physical, modeUnknown: m.unknown, byPurpose };
}

module.exports = handler(async () => {
  const token = await googleToken(), cal = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID || 'primary');
  const all = []; let pageToken = '';
  for (let i = 0; i < 20; i++) {
    const q = new URLSearchParams({ timeMin: `${START}T00:00:00Z`, timeMax: `${YEAR + 1}-01-01T00:00:00Z`, singleEvents: 'true', maxResults: '2500', orderBy: 'startTime' });
    if (pageToken) q.set('pageToken', pageToken);
    const b = await json(`https://www.googleapis.com/calendar/v3/calendars/${cal}/events?${q}`, { headers: { Authorization: 'Bearer ' + token } });
    all.push(...(b.items || [])); pageToken = b.nextPageToken; if (!pageToken) break;
  }
  return summarise(all);
});
module.exports.summarise = summarise; module.exports.purpose = purpose;
