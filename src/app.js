require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { authenticate } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }), cors(), morgan('dev'), express.json({ limit: '2mb' }));

app.use(express.static(path.join(__dirname, '../public')));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', authenticate, require('./routes/projects'));
app.use('/api/issues', authenticate, require('./routes/issues'));
app.use('/api/notifications', authenticate, require('./routes/notifications'));
app.use('/api/dashboard', authenticate, require('./routes/dashboard'));
app.use('/api/admin', authenticate, require('./routes/admin'));

app.use((req, res) => res.status(404).json({ error: 'Route tidak ditemukan' }));
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Data duplikat' });
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(422).json({ error: 'Referensi data tidak valid' });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan server' });
});

module.exports = app;