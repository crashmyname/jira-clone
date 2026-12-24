const router = require('express').Router();
const db = require('../db');
const { projectRole, httpError } = require('../middleware/auth');
const { notifyUser, appUrl } = require('../notify');
const { scopeFor, apply } = require('../visibility');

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
  if (!name || !/^[A-Z][A-Z0-9]{1,9}$/.test(key)) throw httpError(422, 'e.project_key');
  if (await db('projects').where({ key }).first()) throw httpError(409, 'e.key_taken');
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
  if (!p) throw httpError(404, 'e.project_not_found');
  res.json({ ...p,
    statuses: await db('statuses').where({ project_id: p.id }).orderBy('position'),
    members: await db('project_members as pm').join('users as u', 'u.id', 'pm.user_id')
      .where('pm.project_id', p.id).select('u.id', 'u.name', 'u.email', 'pm.role'),
    labels: await db('labels').where({ project_id: p.id }) });
});

router.put('/:projectId', projectRole('admin'), async (req, res) => {
  const { name, description, lead_id, archived } = req.body;
  const issue_visibility = ['all', 'assigned'].includes(req.body.issue_visibility) ? req.body.issue_visibility : undefined;
  const upd = Object.fromEntries(Object.entries({ name, description, lead_id, archived, issue_visibility }).filter(([, v]) => v !== undefined));
  if (Object.keys(upd).length) await db('projects').where({ id: req.params.projectId }).update(upd);
  res.json(await db('projects').where({ id: req.params.projectId }).first());
});

router.delete('/:projectId', projectRole('admin'), async (req, res) => {
  await db('projects').where({ id: req.params.projectId }).del();
  res.status(204).end();
});

// ---- Members
router.post('/:projectId/members', projectRole('admin'), async (req, res) => {
  const { user_id, role = 'member' } = req.body;
  if (!(await db('users').where({ id: user_id }).first())) throw httpError(404, 'e.user_not_found');
  const existed = await db('project_members').where({ project_id: req.params.projectId, user_id }).first();
  await db('project_members').insert({ project_id: req.params.projectId, user_id, role })
    .onConflict(['project_id', 'user_id']).merge({ role });
  if (!existed) {
    const pr = await db('projects').where({ id: req.params.projectId }).first('name');
    await notifyUser(user_id, 'n.added', { actor: req.user.name, project: pr.name, role }, `${appUrl()}/`);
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
  if (used) throw httpError(409, 'e.status_in_use');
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
    throw httpError(409, 'e.sprint_active');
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
  const doneDays = Math.min(Math.max(+req.query.done_days || 30, 1), 365);
  if (sprintId) q.where('i.sprint_id', sprintId);
  else q.where((b) => b.whereNotIn('i.status_id', db('statuses').where({ project_id: req.params.projectId, category: 'done' }).select('id'))
    .orWhere('i.resolved_at', '>=', new Date(Date.now() - doneDays * 864e5))); // tanpa sprint: kolom selesai dibatasi N hari terakhir
  apply(q, await scopeFor(req.user, req.params.projectId));
  const issues = await q.limit(1000);
  res.json({ sprint_id: sprintId || null, done_days: sprintId ? null : doneDays, columns: statuses.map((s) => ({ ...s, issues: issues.filter((i) => i.status_id === s.id) })) });
});

// ---- Laporan (semua angka mengikuti visibilitas user)
router.get('/:projectId/reports/summary', projectRole('viewer'), async (req, res) => {
  const pid = req.params.projectId, scope = await scopeFor(req.user, pid), sc = (qb) => apply(qb, scope);
  const byStatus = await db('issues as i').join('statuses as s', 's.id', 'i.status_id').where('i.project_id', pid).modify(sc)
    .groupBy('s.id', 's.name').select('s.name').count({ total: '*' });
  const byAssignee = await db('issues as i').leftJoin('users as u', 'u.id', 'i.assignee_id').where('i.project_id', pid).modify(sc)
    .groupBy('u.id', 'u.name').select('u.name').count({ total: '*' });
  const byType = await db('issues as i').where('i.project_id', pid).modify(sc).groupBy('i.type').select('i.type').count({ total: '*' });
  const velocity = await db('sprints as sp').leftJoin('issues as i', 'i.sprint_id', 'sp.id')
    .leftJoin('statuses as s', 's.id', 'i.status_id').where('sp.project_id', pid).where('sp.state', 'closed').modify(sc)
    .groupBy('sp.id', 'sp.name').select('sp.name')
    .sum({ points_done: db.raw("CASE WHEN s.category='done' THEN i.story_points ELSE 0 END") });
  res.json({ byStatus, byAssignee, byType, velocity });
});

// Laporan bulanan: issue dibuat vs selesai per bulan + rincian per penanggung jawab untuk satu bulan
router.get('/:projectId/reports/monthly', projectRole('viewer'), async (req, res) => {
  const pid = req.params.projectId, scope = await scopeFor(req.user, pid), sc = (qb) => apply(qb, scope);
  const months = Math.min(Math.max(+req.query.months || 12, 1), 36);
  const since = new Date(); since.setDate(1); since.setHours(0, 0, 0, 0); since.setMonth(since.getMonth() - (months - 1));
  const monthly = (col) => db('issues as i').where('i.project_id', pid).where(col, '>=', since).modify(sc)
    .select(db.raw(`DATE_FORMAT(${col}, '%Y-%m') as m`)).count({ n: '*' }).groupBy('m');
  const [created, resolved] = await Promise.all([monthly('i.created_at'), monthly('i.resolved_at')]);
  const list = [], d = new Date(since);
  for (let i = 0; i < months; i++) { list.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); d.setMonth(d.getMonth() + 1); }
  const get = (a, m) => Number((a.find((x) => x.m === m) || {}).n || 0);
  const open = await db('issues as i').join('statuses as s', 's.id', 'i.status_id').where('i.project_id', pid)
    .whereNot('s.category', 'done').modify(sc).count({ n: '*' }).first();
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month || '') ? req.query.month : list[list.length - 1];
  const [y, mo] = month.split('-').map(Number);
  const from = `${month}-01`, to = mo === 12 ? `${y + 1}-01-01` : `${y}-${String(mo + 1).padStart(2, '0')}-01`;
  const rows = await db('issues as i').leftJoin('users as u', 'u.id', 'i.assignee_id').where('i.project_id', pid).modify(sc)
    .where((b) => b.where((c) => c.where('i.created_at', '>=', from).where('i.created_at', '<', to))
      .orWhere((c) => c.where('i.resolved_at', '>=', from).where('i.resolved_at', '<', to)))
    .groupBy('u.id', 'u.name').select('u.name')
    .select(db.raw('SUM(i.created_at >= ? AND i.created_at < ?) as created', [from, to]))
    .select(db.raw('SUM(i.resolved_at >= ? AND i.resolved_at < ?) as resolved', [from, to]));
  res.json({ series: list.map((m) => ({ month: m, created: get(created, m), resolved: get(resolved, m) })), open: Number(open.n), month,
    byAssignee: rows.map((r) => ({ name: r.name, created: Number(r.created) || 0, resolved: Number(r.resolved) || 0 })) });
});

module.exports = router;