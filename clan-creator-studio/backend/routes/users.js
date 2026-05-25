const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const User = require('../models/User');

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('clanId', 'name');

    res.json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching profile' 
    });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { username, profilePicture } = req.body;

    const user = await User.findById(req.user._id);

    if (username) user.username = username;
    if (profilePicture) user.profilePicture = profilePicture;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        role: user.role,
        profilePicture: user.profilePicture
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating profile' 
    });
  }
});

// @route   GET /api/users/team
// @desc    Get all team members (for task assignment)
// @access  Private (Supervisor/Admin)
router.get('/team', authMiddleware, async (req, res) => {
  try {
    const users = await User.find({ isActive: true })
      .select('username email role stats')
      .sort('role');

    res.json({
      success: true,
      users
    });
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching team members' 
    });
  }
});

module.exports = router;
