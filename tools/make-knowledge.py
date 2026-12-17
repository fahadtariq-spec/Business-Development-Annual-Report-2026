"""Renders every report page with Playwright and writes data/knowledge.txt (the text Claude answers from).
Usage: python3 tools/make-knowledge.py   (needs: node build.js first, pip install playwright)
Refuses to write if the text contains salary, commission, credential or phone-number patterns."""
import re, sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
html = root / 'public' / 'index.html'
if not html.exists(): sys.exit('run node build.js first')
TABS = "metrics overview vs25 cover revenue industry services sources crmleads funnel meetings plan winrate outreach".split()
FORBID = [r'PKR\s*300', r'0\.01327', r'SD=8000', r'[Cc]ommission rate', r'[Ss]alary', r'password', r'passcode', r'(?<!\d)\+?\d{2,3}[ -]?\d{2}[ -]?\d{3}[ -]?\d{4}(?!\d)']
out = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(html.as_uri()); pg.wait_for_timeout(800)
    for t in TABS:
        pg.evaluate(f"location.hash='#/{t}'"); pg.wait_for_timeout(300)
        out.append(f'===== PAGE: {t} =====\n' + pg.inner_text('#view'))
    b.close()
if errs: sys.exit('page errors: ' + repr(errs))
text = '\n\n'.join(out)
for pat in FORBID:
    m = re.search(pat, text)
    if m: sys.exit(f'forbidden pattern {pat!r} found near: {text[max(0,m.start()-60):m.end()+60]!r}')
(root / 'data' / 'knowledge.txt').write_text(text)
print('wrote data/knowledge.txt', len(text), 'chars')
