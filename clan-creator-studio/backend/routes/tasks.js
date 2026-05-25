const express = require('express');
const router = express.Router();
const { authMiddleware, authorizeRole } = require('../middleware/auth');
const Task = require('../models/Task');
const Video = require('../models/Video');
const User = require('../models/User');

// @route   GET /api/tasks
// @desc    Get all tasks (filtered by user role)
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, type, page = 1, limit = 10 } = req.query;
    
    let query = {};
    
    // Filter by assigned user based on role
    if (req.user.role !== 'admin' && req.user.role !== 'supervisor') {
      query.assignedTo = req.user._id;
    }
    
    if (status) {
      query.status = status;
    }
    
    if (type) {
      query.type = type;
    }

    const tasks = await Task.find(query)
      .populate('video', 'title status')
      .populate('assignedTo', 'username email role')
      .populate('assignedBy', 'username email role')
      .sort({ createdAt: -1, priority: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Task.countDocuments(query);

    res.json({
      success: true,
      tasks,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching tasks' 
    });
  }
});

// @route   POST /api/tasks
// @desc    Create a new task (Supervisor/Admin only)
// @access  Private (Supervisor/Admin)
router.post('/', authMiddleware, authorizeRole('supervisor', 'admin'), async (req, res) => {
  try {
    const { videoId, type, assignedTo, priority, dueDate, notes } = req.body;

    // Validate video exists
    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({ 
        success: false, 
        message: 'Video not found' 
      });
    }

    // Validate assignee exists and has appropriate role
    const assignee = await User.findById(assignedTo);
    if (!assignee) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Check role compatibility
    const roleRequirements = {
      'edit': ['editor'],
      'thumbnail': ['thumbnail_designer'],
      'review': ['supervisor', 'admin']
    };

    if (!roleRequirements[type]?.includes(assignee.role)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid user role for task type ${type}` 
      });
    }

    const task = new Task({
      video: videoId,
      type,
      assignedTo,
      assignedBy: req.user._id,
      priority: priority || 'medium',
      dueDate,
      notes
    });

    await task.save();

    // Update video status based on task type
    if (type === 'edit') {
      video.status = 'assigned';
      video.editor = assignedTo;
      await video.save();
    } else if (type === 'thumbnail') {
      video.thumbnailDesigner = assignedTo;
      await video.save();
    }

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(assignedTo.toString()).emit('new-task', {
        taskId: task._id,
        type: task.type,
        videoTitle: video.title
      });
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error creating task' 
    });
  }
});

// @route   PUT /api/tasks/:id/status
// @desc    Update task status
// @access  Private
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['pending', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid status' 
      });
    }

    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({ 
        success: false, 
        message: 'Task not found' 
      });
    }

    // Only assignee or admin/supervisor can update status
    if (task.assignedTo.toString() !== req.user._id.toString() && 
        !['admin', 'supervisor'].includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized to update this task' 
      });
    }

    task.status = status;
    
    if (status === 'completed') {
      task.completedAt = new Date();
      
      // Update video workflow
      const video = await Video.findById(task.video);
      if (video) {
        if (task.type === 'edit') {
          video.status = 'thumbnail_needed';
        } else if (task.type === 'thumbnail') {
          video.status = 'review';
        }
        await video.save();
      }
    } else if (status === 'in_progress') {
      // Mark as in progress
    }

    await task.save();

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('task-updated', {
        taskId: task._id,
        status: task.status
      });
    }

    res.json({
      success: true,
      message: 'Task status updated successfully',
      task
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating task' 
    });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Update task details
// @access  Private (Supervisor/Admin)
router.put('/:id', authMiddleware, authorizeRole('supervisor', 'admin'), async (req, res) => {
  try {
    const { priority, dueDate, notes } = req.body;

    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({ 
        success: false, 
        message: 'Task not found' 
      });
    }

    if (priority) task.priority = priority;
    if (dueDate) task.dueDate = dueDate;
    if (notes !== undefined) task.notes = notes;

    await task.save();

    res.json({
      success: true,
      message: 'Task updated successfully',
      task
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating task' 
    });
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete a task
// @access  Private (Admin/Supervisor)
router.delete('/:id', authMiddleware, authorizeRole('supervisor', 'admin'), async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    
    if (!task) {
      return res.status(404).json({ 
        success: false, 
        message: 'Task not found' 
      });
    }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting task' 
    });
  }
});

module.exports = router;
