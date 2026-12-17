const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    audienceRole: {
      type: String,
      enum: ['all', 'voter', 'candidate', 'admin'],
      default: 'all',
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['election', 'nomination', 'result', 'security', 'announcement'],
      default: 'announcement',
    },
    relatedElectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Election',
      default: null,
    },
    readByUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
