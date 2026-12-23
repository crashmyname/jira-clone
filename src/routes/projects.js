const router = require('express').Router();
const db = require('../db');
const { projectRole, httpError } = require('../middleware/auth');
const { notifyUser, appUrl } = require('../notify');

const DEFAULT_STATUSES = [
  ['To Do', 'todo'], ['In Progress', 'in_progress'], ['In Review', 'in_progress'], ['Done', 'done'],
];

router.get('/', async (req, res) => {
  const q = db('projects').where({ archived: false }).select('projects.*');
  if (req.user.role !== 'admin') {
    q.whereIn('id', db('project_members').where({ user_id: req.user.id }).select('project_id'));
  }
  res.json(await q.orderBy('name'));
});

router.post('/', async (req, res) => {
  const { name, description } = req.body;
  const key = String(req.body.key || '').toUpperCase();
  if (!name || !/^[A-Z][A-Z0-9]{1,9}$/.test(key)) throw httpError(422, 'name wajib & key harus 2-10 huruf/angka kapital');
  if (await db('projects').where({ key }).first()) throw httpError(409, 'Key project sudah dipakai');
  const project = await db.transaction(async (trx) => {
    const [id] = await trx('projects').insert({ key, name, description, lead_id: req.user.id });
    await trx('project_members').insert({ project_id: id, user_id: req.user.id, role: 'admin' });
    await trx('statuses').insert(DEFAULT_STATUSES.map(([n, c], i) => ({ project_id: id, name: n, category: c, position: i })));
    return trx('projects').where({ id }).first();
  });
  res.status(201).json(project);
});

router.get('/:projectId', projectRole('viewer'), async (req, res) => {
  const p = await db('projects').where({ id: req.params.projectId }).first();
  if (!p) throw httpError(404, 'Project tidak ditemukan');
  res.json({ ...p,
    statuses: await db('statuses').where({ project_id: p.id }).orderBy('position'),
    members: await db('project_members as pm').join('users as u', 'u.id', 'pm.user_id')
      .where('pm.project_id', p.id).select('u.id', 'u.name', 'u.email', 'pm.role'),
    labels: await db('labels').where({ project_id: p.id }) });
});

router.put('/:projectId', projectRole('admin'), async (req, res) => {
  const { name, description, lead_id, archived } = req.body;
  const upd = Object.fromEntries(Object.entries({ name, description, lead_id, archived }).filter(([, v]) => v !== undefined));
  await db('projects').where({ id: req.params.projectId }).update(upd);
  res.json(await db('projects').where({ id: req.params.projectId }).first());
});

router.delete('/:projectId', projectRole('admin'), async (req, res) => {
  await db('projects').where({ id: req.params.projectId }).del();
  res.status(204).end();
});

// ---- Members
router.post('/:projectId/members', projectRole('admin'), async (req, res) => {
  const { user_id, role = 'member' } = req.body;
  if (!(await db('users').where({ id: user_id }).first())) throw httpError(404, 'User tidak ditemukan');
  const existed = await db('project_members').where({ project_id: req.params.projectId, user_id }).first();
  await db('project_members').insert({ project_id: req.params.projectId, user_id, role })
    .onConflict(['project_id', 'user_id']).merge({ role });
  if (!existed) {
    const pr = await db('projects').where({ id: req.params.projectId }).first('name');
    await notifyUser(user_id, `${req.user.name} menambahkan Anda ke project ${pr.name}`, `Anda ditambahkan ke project ${pr.name}`,
      `<p>${req.user.name} menambahkan Anda ke project <b>${pr.name}</b> sebagai ${role}.</p>`, `${appUrl()}/`);
  }
  res.status(201).json({ project_id: +req.params.projectId, user_id, role });
});

router.delete('/:projectId/members/:userId', projectRole('admin'), async (req, res) => {
  await db('issues').where({ project_id: req.params.projectId, assignee_id: req.params.userId }).update({ assignee_id: null });
  await db('project_members').where({ project_id: req.params.projectId, user_id: req.params.userId }).del();
  res.status(204).end();
});

// ---- Workflow statuses
router.post('/:projectId/statuses', projectRole('admin'), async (req, res) => {
  const { name, category = 'todo' } = req.body;
  const max = await db('statuses').where({ project_id: req.params.projectId }).max({ m: 'position' }).first();
  const [id] = await db('statuses').insert({ project_id: req.params.projectId, name, category, position: (max.m ?? -1) + 1 });
  res.status(201).json(await db('statuses').where({ id }).first());
});

router.put('/:projectId/statuses/:id', projectRole('admin'), async (req, res) => {
  const { name, category, position } = req.body;
  const upd = Object.fromEntries(Object.entries({ name, category, position }).filter(([, v]) => v !== undefined));
  await db('statuses').where({ id: req.params.id, project_id: req.params.projectId }).update(upd);
  res.json(await db('statuses').where({ id: req.params.id }).first());
});

router.delete('/:projectId/statuses/:id', projectRole('admin'), async (req, res) => {
  const used = await db('issues').where({ status_id: req.params.id }).first();
  if (used) throw httpError(409, 'Status masih dipakai oleh issue');
  await db('statuses').where({ id: req.params.id, project_id: req.params.projectId }).del();
  res.status(204).end();
});

// ---- Labels
router.post('/:projectId/labels', projectRole('member'), async (req, res) => {
  const [id] = await db('labels').insert({ project_id: req.params.projectId, name: req.body.name, color: req.body.color });
  res.status(201).json(await db('labels').where({ id }).first());
});

router.delete('/:projectId/labels/:id', projectRole('admin'), async (req, res) => {
  await db('labels').where({ id: req.params.id, project_id: req.params.projectId }).del();
  res.status(204).end();
});

// ---- Sprints
router.get('/:projectId/sprints', projectRole('viewer'), async (req, res) => {
  res.json(await db('sprints').where({ project_id: req.params.projectId }).orderBy('id', 'desc'));
});

router.post('/:projectId/sprints', projectRole('member'), async (req, res) => {
  const { name, goal, start_date, end_date } = req.body;
  const [id] = await db('sprints').insert({ project_id: req.params.projectId, name, goal, start_date, end_date });
  res.status(201).json(await db('sprints').where({ id }).first());
});

router.put('/:projectId/sprints/:id', projectRole('member'), async (req, res) => {
  const { name, goal, start_date, end_date } = req.body;
  const upd = Object.fromEntries(Object.entries({ name, goal, start_date, end_date }).filter(([, v]) => v !== undefined));
  await db('sprints').where({ id: req.params.id, project_id: req.params.projectId }).update(upd);
  res.json(await db('sprints').where({ id: req.params.id }).first());
});

router.post('/:projectId/sprints/:id/start', projectRole('member'), async (req, res) => {
  if (await db('sprints').where({ project_id: req.params.projectId, state: 'active' }).first())
    throw httpError(409, 'Sudah ada sprint aktif');
  await db('sprints').where({ id: req.params.id, project_id: req.params.projectId })
    .update({ state: 'active', start_date: req.body.start_date || db.fn.now() });
  res.json(await db('sprints').where({ id: req.params.id }).first());
});

// Selesaikan sprint; issue belum selesai dipindah ke sprint lain (move_to) atau backlog.
router.post('/:projectId/sprints/:id/complete', projectRole('member'), async (req, res) => {
  await db.transaction(async (trx) => {
    const unfinished = trx('issues').where({ sprint_id: req.params.id })
      .whereIn('status_id', trx('statuses').whereNot({ category: 'done' }).select('id'));
    await unfinished.update({ sprint_id: req.body.move_to || null });
    await trx('sprints').where({ id: req.params.id }).update({ state: 'closed', completed_at: trx.fn.now() });
  });
  res.json(await db('sprints').where({ id: req.params.id }).first());
});

// ---- Board (kolom per status)
router.get('/:projectId/board', projectRole('viewer'), async (req, res) => {
  let sprintId = req.query.sprint_id;
  if (!sprintId) sprintId = (await db('sprints').where({ project_id: req.params.projectId, state: 'active' }).first())?.id;
  const statuses = await db('statuses').where({ project_id: req.params.projectId }).orderBy('position');
  const q = db('issues as i').leftJoin('users as a', 'a.id', 'i.assignee_id')
    .where('i.project_id', req.params.projectId).whereNot('i.type', 'epic')
    .select('i.id', 'i.number', 'i.type', 'i.title', 'i.priority', 'i.status_id', 'i.story_points',
      'i.assignee_id', 'a.name as assignee_name', 'i.position').orderBy('i.position');
  if (sprintId) q.where('i.sprint_id', sprintId);
  const issues = await q;
  res.json({ sprint_id: sprintId || null, columns: statuses.map((s) => ({ ...s, issues: issues.filter((i) => i.status_id === s.id) })) });
});

// ---- Laporan sederhana
router.get('/:projectId/reports/summary', projectRole('viewer'), async (req, res) => {
  const pid = req.params.projectId;
  const byStatus = await db('issues as i').join('statuses as s', 's.id', 'i.status_id').where('i.project_id', pid)
    .groupBy('s.id', 's.name').select('s.name').count({ total: '*' });
  const byAssignee = await db('issues as i').leftJoin('users as u', 'u.id', 'i.assignee_id').where('i.project_id', pid)
    .groupBy('u.id', 'u.name').select('u.name').count({ total: '*' });
  const byType = await db('issues').where({ project_id: pid }).groupBy('type').select('type').count({ total: '*' });
  const velocity = await db('sprints as sp').leftJoin('issues as i', 'i.sprint_id', 'sp.id')
    .leftJoin('statuses as s', 's.id', 'i.status_id').where('sp.project_id', pid).where('sp.state', 'closed')
    .groupBy('sp.id', 'sp.name').select('sp.name')
    .sum({ points_done: db.raw("CASE WHEN s.category='done' THEN i.story_points ELSE 0 END") });
  res.json({ byStatus, byAssignee, byType, velocity });
});

module.exports = router;
