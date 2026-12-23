const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { authenticate, httpError } = require('../middleware/auth');
const { sendMail, layout } = require('../mailer');
const { appUrl } = require('../notify');

const sign = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
router.use(['/login', '/register', '/forgot-password', '/reset-password'], rateLimit({
  windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan, coba lagi beberapa menit lagi' } }));

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) throw httpError(422, 'name, email, password (min 6) wajib diisi');
  if (await db('users').where({ email }).first()) throw httpError(409, 'Email sudah terdaftar');
  const count = await db('users').count({ c: '*' }).first();
  const role = Number(count.c) === 0 ? 'admin' : 'user'; // user pertama = admin
  const [id] = await db('users').insert({ name, email, password: await bcrypt.hash(password, 10), role });
  const user = { id, name, email, role };
  res.status(201).json({ user, token: sign(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const u = await db('users').where({ email, is_active: true }).first();
  if (!u || !(await bcrypt.compare(password || '', u.password))) throw httpError(401, 'Email atau password salah');
  res.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role }, token: sign(u) });
});

const me = (id) => db('users').where({ id }).first('id', 'name', 'email', 'role', 'avatar_url', 'email_notifications');
router.get('/me', authenticate, async (req, res) => res.json(await me(req.user.id)));

router.put('/me', authenticate, async (req, res) => {
  const upd = {};
  if (req.body.name) upd.name = String(req.body.name).trim();
  if (req.body.email_notifications !== undefined) upd.email_notifications = !!req.body.email_notifications;
  if (Object.keys(upd).length) await db('users').where({ id: req.user.id }).update(upd);
  res.json(await me(req.user.id));
});

router.post('/change-password', authenticate, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!new_password || new_password.length < 6) throw httpError(422, 'Kata sandi baru minimal 6 karakter');
  const u = await db('users').where({ id: req.user.id }).first();
  if (!(await bcrypt.compare(current_password || '', u.password))) throw httpError(400, 'Kata sandi saat ini salah');
  await db('users').where({ id: u.id }).update({ password: await bcrypt.hash(new_password, 10) });
  sendMail(u.email, 'Kata sandi Taskflow diubah', layout('Kata sandi diubah', '<p>Kata sandi akun Anda baru saja diubah. Jika ini bukan Anda, segera atur ulang kata sandi lewat halaman login.</p>', appUrl()));
  res.json({ ok: true });
});

router.post('/forgot-password', async (req, res) => {
  const u = await db('users').where({ email: req.body.email || '', is_active: true }).first();
  if (u) {
    const token = crypto.randomBytes(32).toString('hex');
    await db('password_resets').insert({ user_id: u.id, token_hash: sha(token), expires_at: new Date(Date.now() + 3600e3) });
    sendMail(u.email, 'Atur ulang kata sandi Taskflow', layout('Atur ulang kata sandi',
      '<p>Klik tombol di bawah untuk membuat kata sandi baru. Tautan berlaku 1 jam. Abaikan email ini jika Anda tidak memintanya.</p>',
      `${appUrl()}/#reset=${token}`, 'Atur ulang kata sandi'));
  }
  res.json({ ok: true }); // selalu sama agar email terdaftar tidak bisa ditebak
});

router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  if (!password || password.length < 6) throw httpError(422, 'Kata sandi minimal 6 karakter');
  const r = await db('password_resets').where({ token_hash: sha(token || '') }).whereNull('used_at').where('expires_at', '>', new Date()).first();
  if (!r) throw httpError(400, 'Tautan tidak valid atau sudah kedaluwarsa');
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
