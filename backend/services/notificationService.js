const { Notification, User } = require('../models');

let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

/**
 * Create and emit a real-time notification to a specific user.
 */
async function notifyUser({ recipientId, recipientRole, title, message, type = 'system', relatedEntityType = '', relatedEntityId = '' }) {
  try {
    const notification = await Notification.create({
      recipientId,
      recipientRole,
      title,
      message,
      type,
      relatedEntityType,
      relatedEntityId: relatedEntityId ? String(relatedEntityId) : '',
    });

    if (ioInstance) {
      ioInstance.to(`user:${String(recipientId)}`).emit('notification:new', notification);
    }
    return notification;
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
}

/**
 * Notify all active administrators in MongoDB and broadcast over Socket.IO.
 */
async function notifyAdmins({ title, message, type = 'system', relatedEntityType = '', relatedEntityId = '' }) {
  try {
    const admins = await User.find({ role: 'admin', accountStatus: 'active' }).select('_id');
    const created = await Promise.all(
      admins.map((admin) =>
        notifyUser({
          recipientId: admin._id,
          recipientRole: 'admin',
          title,
          message,
          type,
          relatedEntityType,
          relatedEntityId,
        })
      )
    );
    return created.filter(Boolean);
  } catch (err) {
    console.error('[Notification] Failed to notify admins:', err.message);
    return [];
  }
}

module.exports = { setSocketIO, getSocketIO, notifyUser, notifyAdmins };
