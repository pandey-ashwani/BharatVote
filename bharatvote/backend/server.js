const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { setSocketIO } = require('./services/notificationService');
const { seedDatabaseIfEmpty } = require('./utils/seedData');

async function startServer() {
  await connectDB();
  await seedDatabaseIfEmpty();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, env.jwtSecret);
        socket.join(`user:${decoded.sub}`);
        if (decoded.role) {
          socket.join(`role:${decoded.role}`);
        }
      } catch (_err) {
        // Public socket connection for live turnout only
      }
    }

    socket.on('election:subscribe', (electionId) => {
      if (electionId) {
        socket.join(`election:${electionId}`);
      }
    });
  });

  setSocketIO(io);

  server.listen(env.port, '0.0.0.0', () => {
    console.log(
      `[BharatVote] Educational Demo API running on http://0.0.0.0:${env.port}`
    );
  });
}

startServer().catch((err) => {
  console.error('[BharatVote] Failed to start server:', err);
  process.exit(1);
});
