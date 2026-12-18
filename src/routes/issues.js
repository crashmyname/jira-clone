const router = require('express').Router();
const path = require('path');
const multer = require('multer');
const db = require('../db');
const { assertProjectRole, httpError } = require('../middleware/auth');

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '../../uploads'),
    filename: (req, f, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(f.originalname)}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const TRACKED = ['title', 'description', 'type', 'status_id', 'priority', 'assignee_id', 'parent_id',
  'sprint_id', 'story_points', 'original_estimate_min', 'due_date'];

async function notify(trx, issue, actorId, message, extraUsers = []) {
  const watchers = await trx('issue_watchers').where({ issue_id: issue.id }).pluck('user_id');
  const ids = new Set([...watchers, issue.assignee_id, issue.reporter_id, ...extraUsers]);
  ids.delete(actorId); ids.delete(null); ids.delete(undefined);
  if (ids.size) await trx('notifications').insert([...ids].map((user_id) => ({ user_id, issue_id: issue.id, message })));
}

// Load issue + cek akses project
async function loadIssue(req, min = 'viewer') {
  const issue = await db('issues').where({ id: req.params.id }).first();
  if (!issue) throw httpError(404, 'Issue tidak ditemukan');
  await assertProjectRole(req.user, issue.project_id, min);
  return issue;
}

async function setLabels(trx, issueId, projectId, labelIds) {
  await trx('issue_labels').where({ issue_id: issueId }).del();
  if (labelIds?.length) {
    const valid = await trx('labels').where({ project_id: projectId }).whereIn('id', labelIds).pluck('id');
    if (valid.length) await trx('issue_labels').insert(valid.map((label_id) => ({ issue_id: issueId, label_id })));
  }
}

// ---- List + filter + search
router.get('/', async (req, res) => {
  const { project_id, status_id, assignee_id, reporter_id, type, priority, sprint_id, parent_id, label_id, q } = req.query;
  if (!project_id) throw httpError(422, 'project_id wajib');
  await assertProjectRole(req.user, project_id, 'viewer');
  const page = Math.max(+req.query.page || 1, 1), limit = Math.min(+req.query.limit || 25, 100);
  const base = db('issues as i').where('i.project_id', project_id);
  if (status_id) base.where('i.status_id', status_id);
  if (assignee_id === 'me') base.where('i.assignee_id', req.user.id);
  else if (assignee_id === 'none') base.whereNull('i.assignee_id');
  else if (assignee_id) base.where('i.assignee_id', assignee_id);
  if (reporter_id) base.where('i.reporter_id', reporter_id);
  if (type) base.where('i.type', type);
  if (priority) base.where('i.priority', priority);
  if (parent_id) base.where('i.parent_id', parent_id);
  if (sprint_id === 'backlog') base.whereNull('i.sprint_id');
  else if (sprint_id) base.where('i.sprint_id', sprint_id);
  if (label_id) base.whereIn('i.id', db('issue_labels').where({ label_id }).select('issue_id'));
  if (q) base.where((b) => b.whereLike('i.title', `%${q}%`).orWhereLike('i.description', `%${q}%`));
  const { total } = await base.clone().count({ total: '*' }).first();
  const data = await base.clone().join('projects as p', 'p.id', 'i.project_id')
    .leftJoin('users as a', 'a.id', 'i.assignee_id').join('statuses as s', 's.id', 'i.status_id')
    .select('i.*', db.raw("CONCAT(p.`key`,'-',i.number) as issue_key"), 'a.name as assignee_name', 's.name as status_name')
    .orderBy(req.query.sort || 'i.id', req.query.order === 'asc' ? 'asc' : 'desc').limit(limit).offset((page - 1) * limit);
  res.json({ data, page, limit, total: Number(total) });
});

// ---- Create
router.post('/', async (req, res) => {
  const b = req.body;
  if (!b.project_id || !b.title) throw httpError(422, 'project_id dan title wajib');
  await assertProjectRole(req.user, b.project_id, 'member');
  const issue = await db.transaction(async (trx) => {
    await trx('projects').where({ id: b.project_id }).increment('issue_counter', 1);
    const { issue_counter, key } = await trx('projects').where({ id: b.project_id }).first();
    const status_id = b.status_id || (await trx('statuses').where({ project_id: b.project_id }).orderBy('position').first()).id;
    const [id] = await trx('issues').insert({
      project_id: b.project_id, number: issue_counter, type: b.type, title: b.title, description: b.description,
      status_id, priority: b.priority, reporter_id: req.user.id, assignee_id: b.assignee_id || null,
      parent_id: b.parent_id || null, sprint_id: b.sprint_id || null, story_points: b.story_points,
      original_estimate_min: b.original_estimate_min, due_date: b.due_date, position: Date.now() % 2147483647,
    });
    await setLabels(trx, id, b.project_id, b.label_ids);
    await trx('issue_watchers').insert({ issue_id: id, user_id: req.user.id });
    const created = await trx('issues').where({ id }).first();
    created.issue_key = `${key}-${issue_counter}`;
    if (created.assignee_id) await notify(trx, created, req.user.id, `Anda ditugaskan ke ${created.issue_key}: ${created.title}`);
    return created;
  });
  res.status(201).json(issue);
});

// ---- Detail (by id atau key, mis. PROJ-12)
router.get('/key/:key', async (req, res) => {
  const [pk, num] = req.params.key.split('-');
  const row = await db('issues as i').join('projects as p', 'p.id', 'i.project_id')
    .where({ 'p.key': pk, 'i.number': num }).first('i.id');
  if (!row) throw httpError(404, 'Issue tidak ditemukan');
  req.params.id = row.id;
  return detail(req, res);
});
router.get('/:id', (req, res) => detail(req, res));

async function detail(req, res) {
  const issue = await loadIssue(req);
  const p = await db('projects').where({ id: issue.project_id }).first('key');
  const id = issue.id;
  res.json({
    ...issue, issue_key: `${p.key}-${issue.number}`,
    labels: await db('issue_labels as il').join('labels as l', 'l.id', 'il.label_id').where('il.issue_id', id).select('l.*'),
    subtasks: await db('issues').where({ parent_id: id }).select('id', 'number', 'title', 'type', 'status_id', 'assignee_id'),
    comments: await db('comments as c').leftJoin('users as u', 'u.id', 'c.user_id').where('c.issue_id', id)
      .select('c.*', 'u.name as user_name').orderBy('c.id'),
    attachments: await db('attachments').where({ issue_id: id }),
    worklogs: await db('worklogs').where({ issue_id: id }).orderBy('started_at', 'desc'),
    links: await db('issue_links').where({ source_id: id }).orWhere({ target_id: id }),
    watchers: await db('issue_watchers').where({ issue_id: id }).pluck('user_id'),
    time_spent_min: Number((await db('worklogs').where({ issue_id: id }).sum({ s: 'time_spent_min' }).first()).s || 0),
  });
}

router.get('/:id/activity', async (req, res) => {
  const issue = await loadIssue(req);
  res.json(await db('activity_logs as a').leftJoin('users as u', 'u.id', 'a.user_id')
    .where('a.issue_id', issue.id).select('a.*', 'u.name as user_name').orderBy('a.id', 'desc'));
});

// ---- Update (+ audit log + notifikasi)
router.put('/:id', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  const upd = {};
  for (const f of TRACKED) if (req.body[f] !== undefined) upd[f] = req.body[f] === '' ? null : req.body[f];
  const updated = await db.transaction(async (trx) => {
    if (upd.status_id) {
      const st = await trx('statuses').where({ id: upd.status_id, project_id: issue.project_id }).first();
      if (!st) throw httpError(422, 'status_id tidak valid untuk project ini');
      upd.resolved_at = st.category === 'done' ? trx.fn.now() : null;
    }
    const logs = Object.keys(upd).filter((k) => TRACKED.includes(k) && String(issue[k] ?? '') !== String(upd[k] ?? ''))
      .map((k) => ({ issue_id: issue.id, user_id: req.user.id, field: k, old_value: issue[k] == null ? null : String(issue[k]), new_value: upd[k] == null ? null : String(upd[k]) }));
    if (Object.keys(upd).length) await trx('issues').where({ id: issue.id }).update(upd);
    if (logs.length) await trx('activity_logs').insert(logs);
    if (req.body.label_ids) await setLabels(trx, issue.id, issue.project_id, req.body.label_ids);
    const fresh = await trx('issues').where({ id: issue.id }).first();
    if (logs.length) await notify(trx, fresh, req.user.id, `Issue #${fresh.number} diperbarui: ${logs.map((l) => l.field).join(', ')}`,
      logs.some((l) => l.field === 'assignee_id') ? [fresh.assignee_id] : []);
    return fresh;
  });
  res.json(updated);
});

// ---- Pindah posisi di board (drag & drop)
router.patch('/:id/move', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  const { status_id, position } = req.body;
  const upd = { position: position ?? issue.position };
  let st = null;
  if (status_id && status_id !== issue.status_id) {
    st = await db('statuses').where({ id: status_id, project_id: issue.project_id }).first();
    if (!st) throw httpError(422, 'status_id tidak valid');
    upd.status_id = status_id;
    upd.resolved_at = st.category === 'done' ? db.fn.now() : null;
    await db('activity_logs').insert({ issue_id: issue.id, user_id: req.user.id, field: 'status_id',
      old_value: String(issue.status_id), new_value: String(status_id) });
  }
  await db('issues').where({ id: issue.id }).update(upd);
  const fresh = await db('issues').where({ id: issue.id }).first();
  if (st) await notify(db, fresh, req.user.id, `Issue #${fresh.number} dipindah ke "${st.name}"`);
  res.json(fresh);
});

router.delete('/:id', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  if (issue.reporter_id !== req.user.id) await assertProjectRole(req.user, issue.project_id, 'admin');
  await db('issues').where({ id: issue.id }).del();
  res.status(204).end();
});

// ---- Comments
router.post('/:id/comments', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  if (!req.body.body) throw httpError(422, 'body wajib');
  const [id] = await db('comments').insert({ issue_id: issue.id, user_id: req.user.id, body: req.body.body });
  await notify(db, issue, req.user.id, `Komentar baru di issue #${issue.number}`);
  res.status(201).json(await db('comments').where({ id }).first());
});

router.put('/:id/comments/:cid', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  const n = await db('comments').where({ id: req.params.cid, issue_id: issue.id, user_id: req.user.id }).update({ body: req.body.body });
  if (!n) throw httpError(404, 'Komentar tidak ditemukan / bukan milik Anda');
  res.json(await db('comments').where({ id: req.params.cid }).first());
});

router.delete('/:id/comments/:cid', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  const q = db('comments').where({ id: req.params.cid, issue_id: issue.id });
  if (req.user.role !== 'admin') q.where({ user_id: req.user.id });
  if (!(await q.del())) throw httpError(404, 'Komentar tidak ditemukan');
  res.status(204).end();
});

// ---- Attachments
router.post('/:id/attachments', upload.single('file'), async (req, res) => {
  const issue = await loadIssue(req, 'member');
  if (!req.file) throw httpError(422, 'file wajib');
  const [id] = await db('attachments').insert({ issue_id: issue.id, user_id: req.user.id, filename: req.file.filename,
    original_name: req.file.originalname, mime_type: req.file.mimetype, size: req.file.size });
  res.status(201).json(await db('attachments').where({ id }).first());
});

router.get('/:id/attachments/:aid/download', async (req, res) => {
  const issue = await loadIssue(req);
  const a = await db('attachments').where({ id: req.params.aid, issue_id: issue.id }).first();
  if (!a) throw httpError(404, 'File tidak ditemukan');
  res.download(path.join(__dirname, '../../uploads', a.filename), a.original_name);
});

router.delete('/:id/attachments/:aid', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  await db('attachments').where({ id: req.params.aid, issue_id: issue.id }).del();
  res.status(204).end();
});

// ---- Worklog
router.post('/:id/worklogs', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  const { time_spent_min, description, started_at } = req.body;
  if (!time_spent_min) throw httpError(422, 'time_spent_min wajib');
  const [id] = await db('worklogs').insert({ issue_id: issue.id, user_id: req.user.id, time_spent_min, description,
    started_at: started_at || new Date().toISOString().slice(0, 10) });
  res.status(201).json(await db('worklogs').where({ id }).first());
});

router.delete('/:id/worklogs/:wid', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  await db('worklogs').where({ id: req.params.wid, issue_id: issue.id, user_id: req.user.id }).del();
  res.status(204).end();
});

// ---- Watchers
router.post('/:id/watch', async (req, res) => {
  const issue = await loadIssue(req);
  await db('issue_watchers').insert({ issue_id: issue.id, user_id: req.user.id }).onConflict().ignore();
  res.status(204).end();
});
router.delete('/:id/watch', async (req, res) => {
  const issue = await loadIssue(req);
  await db('issue_watchers').where({ issue_id: issue.id, user_id: req.user.id }).del();
  res.status(204).end();
});

// ---- Links antar issue
router.post('/:id/links', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  const target = await db('issues').where({ id: req.body.target_id, project_id: issue.project_id }).first();
  if (!target || target.id === issue.id) throw httpError(422, 'target_id tidak valid');
  await db('issue_links').insert({ source_id: issue.id, target_id: target.id, type: req.body.type || 'relates' }).onConflict().ignore();
  res.status(201).json({ source_id: issue.id, target_id: target.id, type: req.body.type || 'relates' });
});
router.delete('/:id/links/:lid', async (req, res) => {
  const issue = await loadIssue(req, 'member');
  await db('issue_links').where({ id: req.params.lid }).where((b) => b.where({ source_id: issue.id }).orWhere({ target_id: issue.id })).del();
  res.status(204).end();
});

module.exports = router;
