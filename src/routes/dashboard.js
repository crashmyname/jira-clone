const router = require('express').Router();
const db = require('../db');

router.get('/', async (req, res) => {
  const base = () => db('issues as i').join('projects as p', 'p.id', 'i.project_id').join('statuses as s', 's.id', 'i.status_id')
    .where('p.archived', false).select('i.id', 'i.project_id', 'i.title', 'i.type', 'i.priority', 'i.due_date', 'i.updated_at',
      's.name as status_name', 'p.name as project_name', db.raw("CONCAT(p.`key`,'-',i.number) as issue_key"));
  const assigned = await base().where('i.assignee_id', req.user.id).whereNot('s.category', 'done')
    .orderByRaw('i.due_date IS NULL, i.due_date').limit(50);
  const recent = base().orderBy('i.updated_at', 'desc').limit(10);
  if (req.user.role !== 'admin') { // hanya project yang diikuti, dan hanya issue yang boleh dilihat
    const uid = req.user.id;
    recent.join('project_members as pm', function () { this.on('pm.project_id', '=', 'i.project_id').andOn('pm.user_id', '=', db.raw('?', [uid])); })
      .where((b) => b.where('p.issue_visibility', 'all').orWhere('pm.role', 'admin').orWhere('i.assignee_id', uid).orWhere('i.reporter_id', uid)
        .orWhereIn('i.id', db('issue_watchers').where({ user_id: uid }).select('issue_id')));
  }
  res.json({ assigned, recent: await recent });
});
module.exports = router;