// Asana "My tasks": count of tasks due this year, completed vs open. Read-only.
const { need, START, YEAR, json, handler } = require('./_lib');

function summarise(tasks) {
  const mine = tasks.filter(t => t.due_on && t.due_on.startsWith(String(YEAR)));
  const byMonth = Array(12).fill(0);
  mine.forEach(t => byMonth[Number(t.due_on.slice(5, 7)) - 1]++);
  return { total: mine.length, completed: mine.filter(t => t.completed).length, open: mine.filter(t => !t.completed).length, byMonth };
}

module.exports = handler(async () => {
  need('ASANA_PAT', 'ASANA_WORKSPACE_GID');
  const all = []; let offset = '';
  for (let i = 0; i < 60; i++) {
    const q = new URLSearchParams({ assignee: 'me', workspace: process.env.ASANA_WORKSPACE_GID, completed_since: `${START}T00:00:00Z`, opt_fields: 'due_on,completed', limit: '100' });
    if (offset) q.set('offset', offset);
    const b = await json(`https://app.asana.com/api/1.0/tasks?${q}`, { headers: { Authorization: 'Bearer ' + process.env.ASANA_PAT } });
    all.push(...(b.data || [])); offset = b.next_page && b.next_page.offset; if (!offset) break;
  }
  return summarise(all);
});
module.exports.summarise = summarise;
