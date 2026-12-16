// OPTIONAL password gate (HTTP Basic). Use it only if you cannot use Vercel Authentication / Password Protection.
// To enable: move this file to the project root as middleware.js, run `npm i @vercel/functions`, set REPORT_USER and REPORT_PASSWORD.
// Not tested in this repo. It fails closed: with no REPORT_PASSWORD set, every request gets 503.
import { next } from '@vercel/functions';
export const config = { matcher: '/(.*)' };
export default function middleware(request) {
  const pass = process.env.REPORT_PASSWORD, user = process.env.REPORT_USER || 'mystic';
  if (!pass) return new Response('Set REPORT_PASSWORD', { status: 503 });
  const h = request.headers.get('authorization') || '';
  if (h.startsWith('Basic ')) {
    const [u, ...p] = atob(h.slice(6)).split(':');
    if (u === user && p.join(':') === pass) return next();
  }
  return new Response('Authentication required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Mystic BD Report"' } });
}
