const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const voterRoutes = require('./routes/voterRoutes');
const candidateRoutes = require('./routes/candidateRoutes');
const partyRoutes = require('./routes/partyRoutes');
const constituencyRoutes = require('./routes/constituencyRoutes');
const electionRoutes = require('./routes/electionRoutes');
const nominationRoutes = require('./routes/nominationRoutes');
const votingRoutes = require('./routes/votingRoutes');
const resultRoutes = require('./routes/resultRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Trust reverse proxy (Render / Railway / Nginx) for accurate rate-limiting
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (env.nodeEnv !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('CORS policy blocked this origin.'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}
app.use('/api', apiLimiter);

app.get('/', (_req, res) => {
  res.json({
    success: true,
    service: 'BharatVote API',
    status: 'online',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'BharatVote API',
    mode: 'educational-demo-simulation',
    disclaimer: 'Not an official Election Commission of India service.',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/voters', voterRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/parties', partyRoutes);
app.use('/api/constituencies', constituencyRoutes);
app.use('/api/elections', electionRoutes);
app.use('/api/nominations', nominationRoutes);
app.use('/api/voting', votingRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
