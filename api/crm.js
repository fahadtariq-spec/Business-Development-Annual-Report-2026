// Zoho CRM: deal counts by stage and leads created this year. Read-only (COQL select).
const { START, END, coql, handler } = require('./_lib');

function summarise(deals, leads) {
  const byStage = {}; let wonValue = 0;
  for (const d of deals) { byStage[d.Stage] = (byStage[d.Stage] || 0) + 1; if (d.Stage === 'Closed Won') wonValue += Number(d.Amount || 0); }
  const open = deals.filter(d => !/^Closed/.test(d.Stage));
  const bySource = {}, byStatus = {};
  for (const l of leads) { const s = l.Lead_Source || 'Source blank', t = l.Lead_Status || 'Status blank'; bySource[s] = (bySource[s] || 0) + 1; byStatus[t] = (byStatus[t] || 0) + 1; }
  return { deals: deals.length, won: byStage['Closed Won'] || 0, wonValue: Math.round(wonValue * 100) / 100, open: open.length, openValue: Math.round(open.reduce((s, d) => s + Number(d.Amount || 0), 0) * 100) / 100, byStage, leads: leads.length, bySource, byStatus };
}

module.exports = handler(async () => {
  const [deals, leads] = await Promise.all([
    coql(`select Stage, Amount, Closing_Date from Deals where Closing_Date between '${START}' and '${END}' order by id`),
    coql(`select Lead_Source, Lead_Status, Created_Time from Leads where Created_Time >= '${START}T00:00:00+04:00' order by id`)
  ]);
  return summarise(deals, leads);
});
module.exports.summarise = summarise;
