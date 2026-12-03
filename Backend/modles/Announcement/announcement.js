const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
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
    priority: {
      type: String,
      enum: ['low', 'normal', 'important', 'urgent'],
      default: 'normal',
    },
    targetDepartment: {
      type: String,
      trim: true,
      default: null, // null = all departments
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: content alias for message
announcementSchema.virtual('content').get(function () {
  return this.message;
});

// Virtual: department alias for targetDepartment
announcementSchema.virtual('department').get(function () {
  return this.targetDepartment || 'all';
});

// Virtual: author alias for createdBy
announcementSchema.virtual('author').get(function () {
  return this.createdBy;
});

const Announcement = mongoose.model('Announcement', announcementSchema);
module.exports = Announcement;
