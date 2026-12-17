const Notification = require('../models/Notification');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listNotifications = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;

  const notifications = await Notification.find({
    $or: [{ userId }, { userId: null, audienceRole: { $in: ['all', role] } }],
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const mapped = notifications.map((n) => ({
    ...n,
    isRead: (n.readByUserIds || []).some((id) => id.toString() === userId.toString()),
  }));

  res.json({
    success: true,
    data: mapped,
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { readByUserIds: req.user._id } },
    { new: true }
  );
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  res.json({
    success: true,
    message: 'Notification marked as read.',
    data: notification,
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      $or: [
        { userId: req.user._id },
        { userId: null, audienceRole: { $in: ['all', req.user.role] } },
      ],
    },
    { $addToSet: { readByUserIds: req.user._id } }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead,
};
