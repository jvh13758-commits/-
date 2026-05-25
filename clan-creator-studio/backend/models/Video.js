const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  streamer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  editor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  thumbnailDesigner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  supervisor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // File paths
  originalVideo: {
    type: String,
    required: true
  },
  editedVideo: {
    type: String
  },
  thumbnail: {
    type: String
  },
  
  // Status workflow
  status: {
    type: String,
    enum: ['pending', 'assigned', 'editing', 'thumbnail_needed', 'review', 'approved', 'rejected', 'published'],
    default: 'pending'
  },
  
  // Review feedback
  reviewNotes: {
    type: String
  },
  rejectionReason: {
    type: String
  },
  
  // Statistics (updated after publishing)
  stats: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    shares: { type: Number, default: 0 }
  },
  
  // Metadata
  duration: {
    type: Number // in seconds
  },
  tags: [{
    type: String
  }],
  platform: {
    type: String,
    enum: ['youtube', 'twitch', 'tiktok', 'instagram', 'all'],
    default: 'youtube'
  },
  
  // Publishing info
  publishedAt: {
    type: Date
  },
  publishedUrl: {
    type: String
  }
}, {
  timestamps: true
});

// Index for better query performance
videoSchema.index({ streamer: 1, createdAt: -1 });
videoSchema.index({ status: 1 });
videoSchema.index({ editor: 1 });

module.exports = mongoose.model('Video', videoSchema);
