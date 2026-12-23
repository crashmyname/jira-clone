const router = require('express').Router();
const db = require('../db');
const { httpError } = require('../middleware/auth');

router.use((req, res, next) => (req.user.role === 'admin' ? next() : next(httpError(403, 'Hanya admin'))));

router.get('/users', async (req, res) => {
  res.json(await db('users').select('id', 'name', 'email', 'role', 'is_active', 'created_at').orderBy('id'));
});

router.put('/users/:id', async (req, res) => {
  if (+req.params.id === req.user.id) throw httpError(400, 'Tidak bisa mengubah akun Anda sendiri di sini');
  const upd = {};
  if (['admin', 'user'].includes(req.body.role)) upd.role = req.body.role;
  if (typeof req.body.is_active === 'boolean') upd.is_active = req.body.is_active;
  if (!Object.keys(upd).length) throw httpError(422, 'Tidak ada perubahan');
  await db('users').where({ id: req.params.id }).update(upd);
  res.json(await db('users').where({ id: req.params.id }).first('id', 'name', 'email', 'role', 'is_active'));
});
module.exports = router;