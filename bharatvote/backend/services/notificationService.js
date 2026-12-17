const Notification = require('../models/Notification');

let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

async function createAndEmitNotification({
  userId = null,
  audienceRole = 'all',
  title,
  message,
  type = 'announcement',
  relatedElectionId = null,
}) {
  const notification = await Notification.create({
    userId,
    audienceRole,
    title,
    message,
    type,
    relatedElectionId,
  });

  if (ioInstance) {
    if (userId) {
      ioInstance.to(`user:${userId.toString()}`).emit('notification:new', notification);
    } else if (audienceRole && audienceRole !== 'all') {
      ioInstance.to(`role:${audienceRole}`).emit('notification:new', notification);
    } else {
      ioInstance.emit('notification:new', notification);
    }
  }

  return notification;
}

module.exports = {
  setSocketIO,
  getSocketIO,
  createAndEmitNotification,
};
