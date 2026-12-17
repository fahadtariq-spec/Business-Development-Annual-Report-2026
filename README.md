# Mystic BD Annual Report 2026: Vercel project

Static report (`public/index.html`, built from `data/`) plus four read-only API functions that check Zoho Books, Zoho CRM, Google Calendar and Asana live.

## What is live and what is not
- **Live (checked on every page load, cached 5 minutes):** invoiced revenue ex-VAT, still owed, unpaid invoices (Books); deals, Closed Won, open deals, leads (CRM); calendar events with online / in-person split (Calendar); Asana My Tasks due this year. They appear in the **Live check** table on the Overview page, next to the 15 Dec snapshot, with the difference. The header chip turns green: "Live · n/4 sources".
- **Snapshot (audited 15 Dec 2026):** every other page. Attribution (Fahad vs Abdullah, the 50% credit rule), service and industry tags, Dubai vs Pakistan split, win rates, per-client timelines and Ask answers are rules applied to the data, not fields in the APIs. Making them fully live is a second project (rebuild `data.json` from the APIs on a schedule).
- If a source is not configured or fails, the chip stays "Snapshot 15 Dec 2026" and the page works unchanged.

## Deploy
1. Put this folder in a Git repository and import it in Vercel (framework preset: Other). `vercel.json` sets the build to `node build.js` and the output to `public`.
2. **Protect it before the first deploy.** The report contains client revenue, invoices and (full version) personal salary and commission figures.
   - Vercel: Project > Settings > Deployment Protection > Vercel Authentication (team members only) or Password Protection (paid add-on).
   - Alternative: `optional/middleware.js` (basic-auth gate; instructions inside; untested here).
3. **Board audience?** Set the build command to `node build.js --board`. This removes the Target & commission page and its salary figures from the page source, and the Ask box declines salary and commission questions.
4. Add the environment variables from `.env.example` (Project > Settings > Environment Variables). Missing ones just disable that source.
5. Deploy. Open `/api/books`, `/api/crm`, `/api/calendar`, `/api/asana` once while logged in. A JSON answer means the source works; `{"error":"Not configured: ..."}` names the missing variable.

## Claude search bar (api/ask.js)
- The header search sends each question to `/api/ask`, which calls the Anthropic Messages API with the report text (`data/knowledge.txt`) plus CSV tables of deals, invoices and quotations from `data/data.json`.
- Add `ANTHROPIC_API_KEY` in Vercel (optional `ANTHROPIC_MODEL`, default `claude-sonnet-5-5`; `ASK_RATE_PER_10MIN`, default 20). Without the key the endpoint answers 501 and the page falls back to the built-in search.
- **Cost and exposure:** every question spends your API credits. Keep Deployment Protection on; the same-origin check and rate limit are only a soft guard.
- After changing the template or data run `node build.js && npm run knowledge` (needs Playwright) so `data/knowledge.txt` matches the pages. The script refuses to write text containing salary, commission, password or phone patterns.
- Tested offline with a mocked API (`npm test`); never tested with a real key.

## Credentials (all read-only; I have none of them and none are in these files)
| Source | What to create | Scope |
|---|---|---|
| Zoho Books + CRM | A Self Client at api-console.zoho.com (same data centre as your account, set `ZOHO_DC`). Generate a code, exchange it for a refresh token. | `ZohoBooks.invoices.READ`, `ZohoCRM.coql.READ`, `ZohoCRM.modules.deals.READ`, `ZohoCRM.modules.leads.READ` |
| Books organisation | `ZOHO_BOOKS_ORG_ID`: Books > Settings > Organization Profile | n/a |
| Google Calendar | OAuth client in Google Cloud, consent once, store the refresh token | `calendar.readonly` |
| Asana | Personal access token of the account that owns "My tasks", plus the workspace GID | n/a |

## Checks done here (offline only)
- `npm test` runs the four functions against a mocked network: revenue ex-VAT, owed, deal stages, lead counts, meeting purpose and online / in-person split, Asana counts, and the "not configured" path. They pass.
- The front end was tested with mocked `/api/*` answers: chip, Live check table, and one failing source.
- **Not tested:** real Zoho, Google or Asana calls, real OAuth tokens, `optional/middleware.js`, the Vercel build itself. Expect to fix small things on first contact, most likely:
  - Books list answers may omit `sub_total`. The function then uses `total - tax_total`, then `total / 1.05` and sets `exactExVat:false`. Your 19 VAT-exempt invoices make the last fallback wrong. If `exactExVat` is false, check `/api/books` against the snapshot.
  - The calendar count may differ from the snapshot's 629 (all-day events, declined events, which calendar). The difference shows in the table; align the rule in `api/calendar.js`.
  - Asana count rule (`due_on` in the year) may differ from the report's closing-date rule.

## Updating the numbers in the snapshot
Replace `data/data.json` (same shape) and redeploy. `data/template.html` holds all pages and styling.

## Files
- `build.js` builds `public/index.html`; `--board` builds the board version.
- `api/*.js` serverless functions; `api/_lib.js` token refresh and helpers.
- `test/` offline tests.
