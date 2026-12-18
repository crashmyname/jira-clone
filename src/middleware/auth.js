const jwt = require('jsonwebtoken');
const db = require('../db');

const httpError = (status, message) => Object.assign(new Error(message), { status });
const ROLE_RANK = { viewer: 1, member: 2, admin: 3 };

async function authenticate(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (!token) throw httpError(401, 'Token tidak ditemukan');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { throw httpError(401, 'Token tidak valid'); }
  const user = await db('users').where({ id: payload.id, is_active: true })
    .first('id', 'name', 'email', 'role');
  if (!user) throw httpError(401, 'User tidak ditemukan');
  req.user = user;
  next();
}

// Pastikan user anggota project dengan minimal role tertentu.
async function assertProjectRole(user, projectId, min = 'viewer') {
  if (user.role === 'admin') return 'admin';
  const m = await db('project_members').where({ project_id: projectId, user_id: user.id }).first();
  if (!m || ROLE_RANK[m.role] < ROLE_RANK[min]) throw httpError(403, 'Akses ditolak');
  return m.role;
}

const projectRole = (min) => async (req, res, next) => {
  req.projectRole = await assertProjectRole(req.user, req.params.projectId, min);
  next();
};

module.exports = { authenticate, assertProjectRole, projectRole, httpError };
