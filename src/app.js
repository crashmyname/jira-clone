require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { authenticate } = require('./middleware/auth');
const { tr, langOf } = require('./i18n');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }), cors(), morgan('dev'), express.json({ limit: '2mb' }));

app.use(express.static(path.join(__dirname, '../public')));
app.use((req, res, next) => { req.lang = langOf(req); next(); });
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', authenticate, require('./routes/projects'));
app.use('/api/issues', authenticate, require('./routes/issues'));
app.use('/api/notifications', authenticate, require('./routes/notifications'));
app.use('/api/dashboard', authenticate, require('./routes/dashboard'));
app.use('/api/admin', authenticate, require('./routes/admin'));

app.use((req, res) => res.status(404).json({ error: tr(req.lang, 'e.route_not_found') }));
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: tr(req.lang, err.key || err.message, err.params) });
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: tr(req.lang, 'e.duplicate') });
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(422).json({ error: tr(req.lang, 'e.bad_reference') });
  console.error(err);
  res.status(500).json({ error: tr(req.lang, 'e.server') });
});

module.exports = app;