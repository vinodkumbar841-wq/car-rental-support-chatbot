require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { createApp } = require('./app');
const { initSocketHandlers } = require('./sockets/socketHandler');
const { setSocketIO } = require('./services/notificationService');
const { Setting } = require('./models');

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    await Setting.findOneAndUpdate(
      { key: 'platform' },
      { $setOnInsert: { key: 'platform' } },
      { upsert: true }
    );

    const app = createApp();
    const server = http.createServer(app);

    const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    const io = new Server(server, {
      cors: {
        origin: allowedOrigins,
        credentials: true,
      },
    });

    setSocketIO(io);
    initSocketHandlers(io);

    server.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
