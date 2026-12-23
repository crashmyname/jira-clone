const db = require('./db');
const { push } = require('./notify');

// Pengingat tenggat: issue belum selesai yang jatuh tempo dalam <= 1 hari, dikirim sekali.
async function run() {
  try {
    const rows = await db('issues as i').join('statuses as s', 's.id', 'i.status_id')
      .whereNotNull('i.due_date').whereNotNull('i.assignee_id').whereNull('i.due_reminded_at')
      .whereNot('s.category', 'done').whereRaw('i.due_date <= DATE_ADD(CURDATE(), INTERVAL 1 DAY)').select('i.*');
    for (const i of rows) {
      await push(db, [i.assignee_id], i, `Tenggat issue #${i.number} sudah dekat (${String(i.due_date).slice(0, 10)})`);
      await db('issues').where({ id: i.id }).update({ due_reminded_at: db.fn.now() });
    }
  } catch (e) { console.error('[scheduler]', e.message); }
}
module.exports = () => { run(); setInterval(run, 60 * 60 * 1000); };
