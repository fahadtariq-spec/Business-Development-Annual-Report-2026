// Zoho Books: invoiced revenue (ex-VAT), still owed, unpaid count. Read-only.
const { need, START, END, json, zhead, booksBase, handler } = require('./_lib');

// ex-VAT amount of one invoice. Prefer sub_total; else total - tax_total; else total/1.05 (flagged).
function exVat(i) {
  if (typeof i.sub_total === 'number') return [i.sub_total, true];
  if (typeof i.tax_total === 'number') return [i.total - i.tax_total, true];
  return [i.total / 1.05, false];
}

function summarise(invoices) {
  const live = invoices.filter(i => i.status !== 'draft' && i.status !== 'void');
  let ex = 0, owed = 0, owedCount = 0, exact = true; const byMonth = Array(12).fill(0);
  for (const i of live) {
    const [e, ok] = exVat(i); ex += e; exact = exact && ok;
    byMonth[Number(String(i.date).slice(5, 7)) - 1] += e;
    if (i.balance > 0) { owed += i.balance; owedCount++; }
  }
  const r2 = n => Math.round(n * 100) / 100;
  return { invoices: live.length, exTotal: r2(ex), owed: r2(owed), owedCount, byMonth: byMonth.map(r2), exactExVat: exact };
}

module.exports = handler(async () => {
  need('ZOHO_BOOKS_ORG_ID');
  const all = [];
  for (let page = 1; page <= 30; page++) {
    const b = await json(`${booksBase()}/invoices?organization_id=${process.env.ZOHO_BOOKS_ORG_ID}&date_start=${START}&date_end=${END}&per_page=200&page=${page}`, { headers: await zhead() });
    all.push(...(b.invoices || []));
    if (!b.page_context || !b.page_context.has_more_page) break;
  }
  return summarise(all);
});
module.exports.summarise = summarise;
