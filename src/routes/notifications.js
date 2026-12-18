const router = require('express').Router();
const db = require('../db');

router.get('/', async (req, res) => {
  const q = db('notifications').where({ user_id: req.user.id });
  if (req.query.unread === 'true') q.where({ is_read: false });
  res.json(await q.orderBy('id', 'desc').limit(100));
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
