const jwt = require('jsonwebtoken');
const { User, Dealer, ChatSession } = require('../models');
const { getJwtSecret } = require('../middleware/authMiddleware');

function parseCookies(cookieHeader = '') {
  const out = {};
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function initSocketHandlers(io) {
  io.use(async (socket, next) => {
    try {
      const rawCookie = socket.handshake.headers?.cookie || '';
      const parsed = parseCookies(rawCookie);
      const token = socket.handshake.auth?.token || parsed.token;

      if (token) {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = await User.findById(decoded.id);
        if (user && user.accountStatus === 'active') {
          socket.user = user;
          if (user.role === 'dealer') {
            socket.dealer = await Dealer.findOne({ userId: user._id });
          }
        }
      }
      socket.guestToken = socket.handshake.auth?.guestToken || '';
    } catch (_) {
      // Allow anonymous socket for guest chat sessions
    }
    return next();
  });

  io.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
      if (socket.user.role === 'admin') {
        socket.join('role:admin');
      }
      if (socket.user.role === 'dealer' && socket.dealer) {
        socket.join(`role:dealer:${socket.dealer._id}`);
      }
    }

    socket.on('join_session', async ({ sessionId, guestToken }) => {
      if (!sessionId) return;
      const session = await ChatSession.findOne({ sessionId });
      if (!session) return;

      const allowed =
        socket.user?.role === 'admin' ||
        (socket.user && session.customerId && String(session.customerId) === String(socket.user._id)) ||
        (socket.dealer && session.dealerId && String(session.dealerId) === String(socket.dealer._id)) ||
        (!session.customerId && (guestToken || socket.guestToken) && session.guestToken === (guestToken || socket.guestToken));

      if (allowed) {
        socket.join(`session:${sessionId}`);
      }
    });

    socket.on('leave_session', ({ sessionId }) => {
      if (sessionId) socket.leave(`session:${sessionId}`);
    });

    socket.on('typing', ({ sessionId, senderName }) => {
      if (sessionId) {
        socket.to(`session:${sessionId}`).emit('typing', { sessionId, senderName: senderName || 'User' });
      }
    });

    socket.on('stop_typing', ({ sessionId }) => {
      if (sessionId) {
        socket.to(`session:${sessionId}`).emit('stop_typing', { sessionId });
      }
    });
  });
}

module.exports = { initSocketHandlers };
