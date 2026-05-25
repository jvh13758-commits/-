const express = require('express');
const router = express.Router();
const { authMiddleware, authorizeRole } = require('../middleware/auth');
const Video = require('../models/Video');
const User = require('../models/User');
const Task = require('../models/Task');

// @route   GET /api/stats/dashboard
// @desc    Get dashboard statistics based on user role
// @access  Private
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const stats = {
      overview: {},
      videos: {},
      tasks: {},
      team: []
    };

    // Overall platform stats (for admin/supervisor)
    if (['admin', 'supervisor'].includes(req.user.role)) {
      stats.overview = {
        totalVideos: await Video.countDocuments(),
        totalUsers: await User.countDocuments(),
        activeTasks: await Task.countDocuments({ status: { $in: ['pending', 'in_progress'] } })
      };

      // Videos by status
      const videoStatuses = await Video.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);
      
      stats.videos.byStatus = {};
      videoStatuses.forEach(item => {
        stats.videos.byStatus[item._id] = item.count;
      });

      // Team performance
      stats.team = await User.find({ isActive: true })
        .select('username role stats')
        .limit(10);
    }

    // Personal stats for all users
    const user = await User.findById(req.user._id).select('stats');
    stats.personal = user.stats;

    // Role-specific stats
    switch (req.user.role) {
      case 'streamer':
        stats.videos.myUploads = await Video.countDocuments({ streamer: req.user._id });
        stats.videos.pendingReview = await Video.countDocuments({ 
          streamer: req.user._id, 
          status: { $in: ['review', 'approved'] }
        });
        stats.videos.published = await Video.countDocuments({ 
          streamer: req.user._id, 
          status: 'published'
        });
        
        // Get recent videos with performance
        stats.recentVideos = await Video.find({ streamer: req.user._id })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('title status stats publishedAt');
        break;

      case 'editor':
        stats.tasks.pending = await Task.countDocuments({ 
          assignedTo: req.user._id, 
          type: 'edit',
          status: 'pending'
        });
        stats.tasks.inProgress = await Task.countDocuments({ 
          assignedTo: req.user._id, 
          type: 'edit',
          status: 'in_progress'
        });
        stats.tasks.completed = await Task.countDocuments({ 
          assignedTo: req.user._id, 
          type: 'edit',
          status: 'completed'
        });
        
        // Recent editing tasks
        stats.recentTasks = await Task.find({ 
          assignedTo: req.user._id, 
          type: 'edit'
        })
          .populate('video', 'title')
          .sort({ createdAt: -1 })
          .limit(5);
        break;

      case 'thumbnail_designer':
        stats.tasks.pending = await Task.countDocuments({ 
          assignedTo: req.user._id, 
          type: 'thumbnail',
          status: 'pending'
        });
        stats.tasks.completed = await Task.countDocuments({ 
          assignedTo: req.user._id, 
          type: 'thumbnail',
          status: 'completed'
        });
        
        // Recent thumbnail tasks
        stats.recentTasks = await Task.find({ 
          assignedTo: req.user._id, 
          type: 'thumbnail'
        })
          .populate('video', 'title')
          .sort({ createdAt: -1 })
          .limit(5);
        break;

      case 'supervisor':
        stats.videos.awaitingReview = await Video.countDocuments({ status: 'review' });
        stats.videos.approved = await Video.countDocuments({ 
          supervisor: req.user._id, 
          status: 'approved'
        });
        stats.videos.rejected = await Video.countDocuments({ 
          supervisor: req.user._id, 
          status: 'rejected'
        });
        
        // Recent reviews
        stats.recentReviews = await Video.find({ supervisor: req.user._id })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('title status reviewNotes rejectionReason stats');
        break;
    }

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching statistics' 
    });
  }
});

// @route   GET /api/stats/videos/:videoId
// @desc    Get detailed statistics for a specific video
// @access  Private
router.get('/videos/:videoId', authMiddleware, async (req, res) => {
  try {
    const video = await Video.findById(req.params.videoId)
      .populate('streamer', 'username')
      .populate('editor', 'username')
      .populate('thumbnailDesigner', 'username');

    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    // Check permissions
    const isAuthorized = 
      req.user.role === 'admin' ||
      req.user.role === 'supervisor' ||
      video.streamer._id.toString() === req.user._id.toString() ||
      (video.editor && video.editor._id.toString() === req.user._id.toString()) ||
      (video.thumbnailDesigner && video.thumbnailDesigner._id.toString() === req.user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to view these statistics' 
      });
    }

    res.json({
      success: true,
      videoStats: {
        title: video.title,
        status: video.status,
        stats: video.stats,
        publishedAt: video.publishedAt,
        workflow: {
          uploadedBy: video.streamer.username,
          editedBy: video.editor?.username || 'Not assigned',
          thumbnailBy: video.thumbnailDesigner?.username || 'Not assigned',
          reviewedBy: video.supervisor ? 'Supervisor' : 'Not reviewed'
        }
      }
    });
  } catch (error) {
    console.error('Get video stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching video statistics' 
    });
  }
});

// @route   GET /api/stats/team-performance
// @desc    Get team performance metrics (Admin/Supervisor only)
// @access  Private (Admin/Supervisor)
router.get('/team-performance', authMiddleware, authorizeRole('admin', 'supervisor'), async (req, res) => {
  try {
    const timeRange = req.query.range || '30'; // days
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(timeRange));

    // Get all users with their stats
    const users = await User.find({ isActive: true, role: { $ne: 'admin' } })
      .select('username role stats')
      .lean();

    // Calculate performance metrics
    const performance = users.map(user => ({
      username: user.username,
      role: user.role,
      totalWork: user.stats.videosUploaded + user.stats.videosEdited + user.stats.thumbnailsCreated,
      videosUploaded: user.stats.videosUploaded,
      videosEdited: user.stats.videosEdited,
      thumbnailsCreated: user.stats.thumbnailsCreated,
      videosApproved: user.stats.videosApproved
    }));

    // Sort by total work
    performance.sort((a, b) => b.totalWork - a.totalWork);

    res.json({
      success: true,
      performance,
      timeRange: `${timeRange} days`
    });
  } catch (error) {
    console.error('Get team performance error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching team performance' 
    });
  }
});

module.exports = router;
