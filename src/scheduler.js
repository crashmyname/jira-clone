const db = require('./db');
const { push } = require('./notify');
const ymd = (d) => { const x = new Date(d), p = (n) => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };

// Pengingat tenggat: issue belum selesai yang jatuh tempo dalam <= 1 hari, dikirim sekali.
async function run() {
  try {
    const rows = await db('issues as i').join('statuses as s', 's.id', 'i.status_id')
      .whereNotNull('i.due_date').whereNotNull('i.assignee_id').whereNull('i.due_reminded_at')
      .whereNot('s.category', 'done').whereRaw('i.due_date <= DATE_ADD(CURDATE(), INTERVAL 1 DAY)').select('i.*');
    for (const i of rows) {
      await push(db, [i.assignee_id], i, 'n.due', { n: i.number, date: ymd(i.due_date) });
      await db('issues').where({ id: i.id }).update({ due_reminded_at: db.fn.now() });
    }
  } catch (e) { console.error('[scheduler]', e.message); }
}
module.exports = () => { run(); setInterval(run, 60 * 60 * 1000); };