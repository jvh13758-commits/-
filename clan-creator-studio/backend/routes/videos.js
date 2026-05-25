const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authMiddleware, authorizeRole } = require('../middleware/auth');
const Video = require('../models/Video');
const Task = require('../models/Task');
const User = require('../models/User');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = `./uploads/${file.fieldname}/`;
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB limit
});

// @route   POST /api/videos/upload
// @desc    Upload a new video (Streamer only)
// @access  Private (Streamer)
router.post('/upload', authMiddleware, authorizeRole('streamer', 'admin'), upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No video file uploaded' 
      });
    }

    const { title, description, tags, platform } = req.body;

    const video = new Video({
      title,
      description,
      streamer: req.user._id,
      originalVideo: req.file.path,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      platform: platform || 'youtube',
      duration: req.body.duration || 0
    });

    await video.save();

    // Update user stats
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.videosUploaded': 1 }
    });

    // Emit socket event for new video
    const io = req.app.get('io');
    if (io) {
      io.emit('new-video', { videoId: video._id, streamer: req.user.username });
    }

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully',
      video
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error uploading video' 
    });
  }
});

// @route   GET /api/videos
// @desc    Get all videos with filters
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, page = 1, limit = 10, search } = req.query;
    
    let query = {};
    
    // Filter by role
    if (req.user.role === 'streamer') {
      query.streamer = req.user._id;
    } else if (req.user.role === 'editor') {
      query.editor = req.user._id;
    } else if (req.user.role === 'thumbnail_designer') {
      query.thumbnailDesigner = req.user._id;
    }
    
    // Filter by status
    if (status) {
      query.status = status;
    }
    
    // Search by title
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const videos = await Video.find(query)
      .populate('streamer', 'username email')
      .populate('editor', 'username email')
      .populate('thumbnailDesigner', 'username email')
      .populate('supervisor', 'username email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Video.countDocuments(query);

    res.json({
      success: true,
      videos,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching videos' 
    });
  }
});

// @route   GET /api/videos/:id
// @desc    Get single video details
// @access  Private
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('streamer', 'username email')
      .populate('editor', 'username email')
      .populate('thumbnailDesigner', 'username email')
      .populate('supervisor', 'username email');

    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    res.json({
      success: true,
      video
    });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching video' 
    });
  }
});

// @route   PUT /api/videos/:id/edit
// @desc    Upload edited video (Editor only)
// @access  Private (Editor)
router.put('/:id/edit', authMiddleware, authorizeRole('editor', 'admin'), upload.single('editedVideo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No edited video file uploaded' 
      });
    }

    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    video.editedVideo = req.file.path;
    video.status = 'thumbnail_needed';
    video.editor = req.user._id;

    await video.save();

    // Update editor stats
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.videosEdited': 1 }
    });

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('video-updated', { videoId: video._id, status: video.status });
    }

    res.json({
      success: true,
      message: 'Edited video uploaded successfully',
      video
    });
  } catch (error) {
    console.error('Edit video error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating video' 
    });
  }
});

// @route   PUT /api/videos/:id/thumbnail
// @desc    Upload thumbnail (Thumbnail Designer only)
// @access  Private (Thumbnail Designer)
router.put('/:id/thumbnail', authMiddleware, authorizeRole('thumbnail_designer', 'admin'), upload.single('thumbnail'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No thumbnail file uploaded' 
      });
    }

    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    video.thumbnail = req.file.path;
    video.status = 'review';
    video.thumbnailDesigner = req.user._id;

    await video.save();

    // Update designer stats
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { 'stats.thumbnailsCreated': 1 }
    });

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('video-updated', { videoId: video._id, status: video.status });
    }

    res.json({
      success: true,
      message: 'Thumbnail uploaded successfully',
      video
    });
  } catch (error) {
    console.error('Thumbnail upload error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error uploading thumbnail' 
    });
  }
});

// @route   PUT /api/videos/:id/review
// @desc    Review and approve/reject video (Supervisor only)
// @access  Private (Supervisor/Admin)
router.put('/:id/review', authMiddleware, authorizeRole('supervisor', 'admin'), async (req, res) => {
  try {
    const { action, reviewNotes, rejectionReason } = req.body;
    
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid action. Use "approve" or "reject"' 
      });
    }

    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    video.supervisor = req.user._id;
    video.reviewNotes = reviewNotes || '';

    if (action === 'approve') {
      video.status = 'approved';
      video.rejectionReason = '';
    } else {
      video.status = 'rejected';
      video.rejectionReason = rejectionReason || 'No reason provided';
    }

    await video.save();

    // Update supervisor stats
    if (action === 'approve') {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { 'stats.videosApproved': 1 }
      });
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('video-reviewed', { 
        videoId: video._id, 
        status: video.status,
        action 
      });
    }

    res.json({
      success: true,
      message: `Video ${action}d successfully`,
      video
    });
  } catch (error) {
    console.error('Review error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error reviewing video' 
    });
  }
});

// @route   PUT /api/videos/:id/publish
// @desc    Publish video (Admin only)
// @access  Private (Admin)
router.put('/:id/publish', authMiddleware, authorizeRole('admin'), async (req, res) => {
  try {
    const { publishedUrl } = req.body;
    
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    if (video.status !== 'approved') {
      return res.status(400).json({ 
        success: false, 
        message: 'Only approved videos can be published' 
      });
    }

    video.status = 'published';
    video.publishedUrl = publishedUrl;
    video.publishedAt = new Date();

    await video.save();

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('video-published', { videoId: video._id, url: publishedUrl });
    }

    res.json({
      success: true,
      message: 'Video published successfully',
      video
    });
  } catch (error) {
    console.error('Publish error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error publishing video' 
    });
  }
});

// @route   PUT /api/videos/:id/stats
// @desc    Update video statistics
// @access  Private
router.put('/:id/stats', authMiddleware, async (req, res) => {
  try {
    const { views, likes, comments, shares } = req.body;
    
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    if (views !== undefined) video.stats.views = views;
    if (likes !== undefined) video.stats.likes = likes;
    if (comments !== undefined) video.stats.comments = comments;
    if (shares !== undefined) video.stats.shares = shares;

    await video.save();

    res.json({
      success: true,
      message: 'Statistics updated successfully',
      video
    });
  } catch (error) {
    console.error('Update stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating statistics' 
    });
  }
});

// @route   DELETE /api/videos/:id
// @desc    Delete a video
// @access  Private (Admin)
router.delete('/:id', authMiddleware, authorizeRole('admin'), async (req, res) => {
  try {
    const video = await Video.findByIdAndDelete(req.params.id);
    
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting video' 
    });
  }
});

module.exports = router;
