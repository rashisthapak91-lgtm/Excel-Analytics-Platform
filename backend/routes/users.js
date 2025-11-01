const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Upload = require('../models/Upload');
const Analysis = require('../models/Analysis');
const { verifyToken } = require('../middleware/auth');

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const { name, email } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    
    // Check if email is already taken
    if (email) {
      const existingUser = await User.findOne({ 
        email, 
        _id: { $ne: req.userId } 
      });
      
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }
    }
    
    const user = await User.findByIdAndUpdate(
      req.userId,
      updateData,
      { new: true }
    ).select('-password');
    
    res.json({
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

// @route   PUT /api/users/password
// @desc    Change password
// @access  Private
router.put('/password', verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        message: 'Current password and new password are required' 
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ 
        message: 'New password must be at least 6 characters' 
      });
    }
    
    const user = await User.findById(req.userId);
    
    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    
    // Update password
    user.password = newPassword;
    await user.save();
    
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ message: 'Error changing password' });
  }
});

// @route   GET /api/users/statistics
// @desc    Get user statistics
// @access  Private
router.get('/statistics', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const uploadCount = await Upload.countDocuments({ user: req.userId });
    const analysisCount = await Analysis.countDocuments({ user: req.userId });
    
    // Get storage usage
    const uploads = await Upload.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: null,
          totalStorage: { $sum: '$fileSize' }
        }
      }
    ]);
    
    const totalStorage = uploads[0]?.totalStorage || 0;
    
    // Get recent activity
    const recentUploads = await Upload.find({ user: req.userId })
      .sort({ uploadedAt: -1 })
      .limit(5)
      .select('originalName fileSize uploadedAt');
    
    const recentAnalyses = await Analysis.find({ user: req.userId })
      .populate('upload', 'originalName')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title chartType createdAt upload');
    
    res.json({
      statistics: {
        uploadCount,
        analysisCount,
        totalStorage: formatBytes(totalStorage),
        accountCreated: user.createdAt,
        lastLogin: user.lastLogin
      },
      recentActivity: {
        uploads: recentUploads,
        analyses: recentAnalyses
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ message: 'Error fetching statistics' });
  }
});

// Helper function to format bytes
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

module.exports = router;
