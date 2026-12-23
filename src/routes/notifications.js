const router = require('express').Router();
const db = require('../db');
const { tr } = require('../i18n');

router.get('/', async (req, res) => {
  const q = db('notifications').where({ user_id: req.user.id });
  if (req.query.unread === 'true') q.where({ is_read: false });
  const rows = await q.orderBy('id', 'desc').limit(100);
  res.json(rows.map((r) => ({ ...r, message: r.msg_key ? tr(req.lang, r.msg_key, JSON.parse(r.msg_params || '{}')) : r.message })));
});
router.post('/read-all', async (req, res) => {
  await db('notifications').where({ user_id: req.user.id }).update({ is_read: true });
  res.status(204).end();
});
router.post('/:id/read', async (req, res) => {
  await db('notifications').where({ id: req.params.id, user_id: req.user.id }).update({ is_read: true });
  res.status(204).end();
});
module.exports = router;