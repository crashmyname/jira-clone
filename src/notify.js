const db = require('./db');
const { sendMail, layout, esc } = require('./mailer');
const appUrl = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

// Email dikirim di luar transaksi agar tidak menahan request.
function queueMail(userIds, subject, title, body, link) {
  setImmediate(async () => {
    try {
      const users = await db('users').whereIn('id', userIds).where({ is_active: true, email_notifications: true }).select('email');
      for (const u of users) await sendMail(u.email, subject, layout(title, body, link));
    } catch (e) { console.error('[mail]', e.message); }
  });
}

async function push(trx, userIds, issue, message) {
  if (!userIds.length) return;
  await trx('notifications').insert(userIds.map((user_id) => ({ user_id, issue_id: issue.id, message })));
  const p = await db('projects').where({ id: issue.project_id }).first('key');
  const key = `${p.key}-${issue.number}`;
  queueMail(userIds, `[${key}] ${message}`, message, `<p><b>${esc(key)}</b> — ${esc(issue.title)}</p>`, `${appUrl()}/#issue=${issue.id}`);
}

async function notify(trx, issue, actorId, message, extraUsers = []) {
  const watchers = await trx('issue_watchers').where({ issue_id: issue.id }).pluck('user_id');
  const ids = new Set([...watchers, issue.assignee_id, issue.reporter_id, ...extraUsers]);
  ids.delete(actorId); ids.delete(null); ids.delete(undefined);
  await push(trx, [...ids], issue, message);
}

// @email di komentar -> notifikasi ke anggota project
async function mention(issue, actor, text) {
  const emails = [...new Set((String(text).match(/@([\w.+-]+@[\w.-]+\.\w+)/g) || []).map((e) => e.slice(1).toLowerCase()))];
  if (!emails.length) return;
  const ids = await db('users as u').join('project_members as pm', 'pm.user_id', 'u.id')
    .where('pm.project_id', issue.project_id).whereIn('u.email', emails).whereNot('u.id', actor.id).pluck('u.id');
  await push(db, ids, issue, `${actor.name} menyebut Anda di issue #${issue.number}`);
}

// Notifikasi non-issue (mis. ditambahkan ke project)
async function notifyUser(userId, message, subject, body, link) {
  await db('notifications').insert({ user_id: userId, message });
  queueMail([userId], subject, message, body, link);
}
module.exports = { notify, push, mention, notifyUser, queueMail, appUrl };
