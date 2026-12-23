const router = require('express').Router();
const db = require('../db');

router.get('/', async (req, res) => {
  const base = () => db('issues as i').join('projects as p', 'p.id', 'i.project_id').join('statuses as s', 's.id', 'i.status_id')
    .where('p.archived', false).select('i.id', 'i.project_id', 'i.title', 'i.type', 'i.priority', 'i.due_date', 'i.updated_at',
      's.name as status_name', 'p.name as project_name', db.raw("CONCAT(p.`key`,'-',i.number) as issue_key"));
  const assigned = await base().where('i.assignee_id', req.user.id).whereNot('s.category', 'done')
    .orderByRaw('i.due_date IS NULL, i.due_date').limit(50);
  const recent = base().orderBy('i.updated_at', 'desc').limit(10);
  if (req.user.role !== 'admin') recent.whereIn('i.project_id', db('project_members').where({ user_id: req.user.id }).select('project_id'));
  res.json({ assigned, recent: await recent });
});
module.exports = router;
