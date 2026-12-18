const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authenticate, httpError } = require('../middleware/auth');

const sign = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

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

router.get('/me', authenticate, (req, res) => res.json(req.user));

router.put('/me', authenticate, async (req, res) => {
  const upd = {};
  if (req.body.name) upd.name = req.body.name;
  if (req.body.avatar_url !== undefined) upd.avatar_url = req.body.avatar_url;
  if (req.body.password) upd.password = await bcrypt.hash(req.body.password, 10);
  if (Object.keys(upd).length) await db('users').where({ id: req.user.id }).update(upd);
  res.json(await db('users').where({ id: req.user.id }).first('id', 'name', 'email', 'avatar_url', 'role'));
});

router.get('/users', authenticate, async (req, res) => {
  const q = db('users').where({ is_active: true }).select('id', 'name', 'email', 'avatar_url');
  if (req.query.q) q.where((b) => b.whereLike('name', `%${req.query.q}%`).orWhereLike('email', `%${req.query.q}%`));
  res.json(await q.limit(50));
});

module.exports = router;
