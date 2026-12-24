const db = require('./db');

// Mode visibilitas per project (projects.issue_visibility):
//   'all'      : semua anggota melihat semua issue (default)
//   'assigned' : member/viewer hanya melihat issue yang ditugaskan kepadanya, dibuatnya, atau diikutinya.
// Admin project dan admin global selalu melihat semua.
async function scopeFor(user, projectId) {
  if (user.role === 'admin') return { restricted: false };
  const p = await db('projects').where({ id: projectId }).first('issue_visibility');
  if (!p || p.issue_visibility !== 'assigned') return { restricted: false };
  const m = await db('project_members').where({ project_id: projectId, user_id: user.id }).first('role');
  return { restricted: !m || m.role !== 'admin', uid: user.id };
}

// Terapkan ke query knex yang memakai alias tabel issues (default "i")
function apply(q, scope, alias = 'i') {
  if (!scope.restricted) return q;
  return q.where((b) => b.where(`${alias}.assignee_id`, scope.uid).orWhere(`${alias}.reporter_id`, scope.uid)
    .orWhereIn(`${alias}.id`, db('issue_watchers').where({ user_id: scope.uid }).select('issue_id')));
}

async function canSee(user, issue, scope) {
  const s = scope || (await scopeFor(user, issue.project_id));
  if (!s.restricted) return true;
  if (issue.assignee_id === user.id || issue.reporter_id === user.id) return true;
  return !!(await db('issue_watchers').where({ issue_id: issue.id, user_id: user.id }).first());
}
module.exports = { scopeFor, apply, canSee };