const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { authenticate, httpError } = require('../middleware/auth');
const { sendMail, layout } = require('../mailer');
const { appUrl } = require('../notify');
const { tr } = require('../i18n');

const sign = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
router.use(['/login', '/register', '/forgot-password', '/reset-password'], rateLimit({
  windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false,
  message: (req) => ({ error: tr(req.lang, 'e.rate_limit') }) }));

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) throw httpError(422, 'e.register_required');
  if (await db('users').where({ email }).first()) throw httpError(409, 'e.email_taken');
  const count = await db('users').count({ c: '*' }).first();
  const role = Number(count.c) === 0 ? 'admin' : 'user'; // user pertama = admin
  const [id] = await db('users').insert({ name, email, password: await bcrypt.hash(password, 10), role, lang: req.lang });
  const user = { id, name, email, role };
  res.status(201).json({ user, token: sign(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const u = await db('users').where({ email, is_active: true }).first();
  if (!u || !(await bcrypt.compare(password || '', u.password))) throw httpError(401, 'e.login_failed');
  res.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role }, token: sign(u) });
});

const me = (id) => db('users').where({ id }).first('id', 'name', 'email', 'role', 'avatar_url', 'email_notifications', 'lang');
router.get('/me', authenticate, async (req, res) => res.json(await me(req.user.id)));

router.put('/me', authenticate, async (req, res) => {
  const upd = {};
  if (req.body.name) upd.name = String(req.body.name).trim();
  if (['id', 'en', 'ja'].includes(req.body.lang)) upd.lang = req.body.lang;
  if (req.body.email_notifications !== undefined) upd.email_notifications = !!req.body.email_notifications;
  if (Object.keys(upd).length) await db('users').where({ id: req.user.id }).update(upd);
  res.json(await me(req.user.id));
});

router.post('/change-password', authenticate, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!new_password || new_password.length < 6) throw httpError(422, 'e.password_min');
  const u = await db('users').where({ id: req.user.id }).first();
  if (!(await bcrypt.compare(current_password || '', u.password))) throw httpError(400, 'e.current_pw_wrong');
  await db('users').where({ id: u.id }).update({ password: await bcrypt.hash(new_password, 10) });
  sendMail(u.email, tr(u.lang, 'm.pw_changed_subject'), layout(u.lang, tr(u.lang, 'm.pw_changed_title'), `<p>${tr(u.lang, 'm.pw_changed_body')}</p>`, appUrl()));
  res.json({ ok: true });
});

router.post('/forgot-password', async (req, res) => {
  const u = await db('users').where({ email: req.body.email || '', is_active: true }).first();
  if (u) {
    const token = crypto.randomBytes(32).toString('hex');
    await db('password_resets').insert({ user_id: u.id, token_hash: sha(token), expires_at: new Date(Date.now() + 3600e3) });
    sendMail(u.email, tr(u.lang, 'm.reset_subject'), layout(u.lang, tr(u.lang, 'm.reset_title'), `<p>${tr(u.lang, 'm.reset_body')}</p>`,
      `${appUrl()}/#reset=${token}`, tr(u.lang, 'm.reset_btn')));
  }
  res.json({ ok: true }); // selalu sama agar email terdaftar tidak bisa ditebak
});

router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  if (!password || password.length < 6) throw httpError(422, 'e.password_min');
  const r = await db('password_resets').where({ token_hash: sha(token || '') }).whereNull('used_at').where('expires_at', '>', new Date()).first();
  if (!r) throw httpError(400, 'e.reset_invalid');
  await db('users').where({ id: r.user_id }).update({ password: await bcrypt.hash(password, 10) });
  await db('password_resets').where({ id: r.id }).update({ used_at: new Date() });
  res.json({ ok: true });
});

router.get('/users', authenticate, async (req, res) => {
  const q = db('users').where({ is_active: true }).select('id', 'name', 'email', 'avatar_url');
  if (req.query.q) q.where((b) => b.whereLike('name', `%${req.query.q}%`).orWhereLike('email', `%${req.query.q}%`));
  res.json(await q.limit(50));
});

module.exports = router;