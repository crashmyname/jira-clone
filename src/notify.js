const db = require('./db');
const { sendMail, layout, esc } = require('./mailer');
const { tr } = require('./i18n');
const appUrl = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

// Email dikirim di luar transaksi, dalam bahasa masing-masing penerima.
// build(lang) -> { subject, title, body }
function queueMail(userIds, build, link) {
  setImmediate(async () => {
    try {
      const users = await db('users').whereIn('id', userIds).where({ is_active: true, email_notifications: true }).select('email', 'lang');
      for (const u of users) {
        const lang = u.lang || 'id', m = build(lang);
        await sendMail(u.email, m.subject, layout(lang, m.title, m.body, link));
      }
    } catch (e) { console.error('[mail]', e.message); }
  });
}

// Notifikasi disimpan sebagai key + params, diterjemahkan saat dibaca sesuai bahasa pembaca.
async function push(trx, userIds, issue, key, params) {
  if (!userIds.length) return;
  await trx('notifications').insert(userIds.map((user_id) => ({
    user_id, issue_id: issue.id, message: tr('id', key, params), msg_key: key, msg_params: JSON.stringify(params || {}) })));
  const p = await db('projects').where({ id: issue.project_id }).first('key');
  const ik = `${p.key}-${issue.number}`;
  queueMail(userIds, (lang) => { const msg = tr(lang, key, params);
    return { subject: `[${ik}] ${msg}`, title: msg, body: `<p><b>${esc(ik)}</b> — ${esc(issue.title)}</p>` }; }, `${appUrl()}/#issue=${issue.id}`);
}

async function notify(trx, issue, actorId, key, params, extraUsers = []) {
  const watchers = await trx('issue_watchers').where({ issue_id: issue.id }).pluck('user_id');
  const ids = new Set([...watchers, issue.assignee_id, issue.reporter_id, ...extraUsers]);
  ids.delete(actorId); ids.delete(null); ids.delete(undefined);
  await push(trx, [...ids], issue, key, params);
}

// @email di komentar -> notifikasi ke anggota project
async function mention(issue, actor, text) {
  const emails = [...new Set((String(text).match(/@([\w.+-]+@[\w.-]+\.\w+)/g) || []).map((e) => e.slice(1).toLowerCase()))];
  if (!emails.length) return;
  const ids = await db('users as u').join('project_members as pm', 'pm.user_id', 'u.id')
    .where('pm.project_id', issue.project_id).whereIn('u.email', emails).whereNot('u.id', actor.id).pluck('u.id');
  if (ids.length) await db('issue_watchers').insert(ids.map((user_id) => ({ issue_id: issue.id, user_id }))).onConflict().ignore();
  await push(db, ids, issue, 'n.mentioned', { actor: actor.name, n: issue.number });
}

// Notifikasi non-issue: ditambahkan ke project
async function notifyUser(userId, key, params, link) {
  await db('notifications').insert({ user_id: userId, message: tr('id', key, params), msg_key: key, msg_params: JSON.stringify(params) });
  queueMail([userId], (lang) => ({ subject: tr(lang, 'm.added_subject', params), title: tr(lang, key, params),
    body: `<p>${tr(lang, 'm.added_body', params, true)}</p>` }), link);
}
module.exports = { notify, push, mention, notifyUser, queueMail, appUrl };