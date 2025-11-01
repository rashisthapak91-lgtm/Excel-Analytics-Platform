const express = require('express');
const router = express.Router();
const fs = require('fs');
const User = require('../models/User');
const Upload = require('../models/Upload');
const Analysis = require('../models/Analysis');
const { verifyToken, isAdmin, isAdminOrSuperAdmin } = require('../middleware/auth');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Admin or Super Admin
router.get('/dashboard', verifyToken, isAdminOrSuperAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const totalUploads = await Upload.countDocuments();
    const totalAnalyses = await Analysis.countDocuments();
    
    // Calculate total storage used
    const uploads = await Upload.aggregate([
      {
        $group: {
          _id: null,
          totalStorage: { $sum: '$fileSize' }
        }
      }
    ]);
    
    const totalStorage = uploads[0]?.totalStorage || 0;
    
    // Get recent activity
    const recentUploads = await Upload.find()
      .populate('user', 'name email')
      .sort({ uploadedAt: -1 })
      .limit(10);
    
    const recentAnalyses = await Analysis.find()
      .populate('user', 'name email')
      .populate('upload', 'originalName')
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json({
      statistics: {
        totalUsers,
        activeUsers,
        totalUploads,
        totalAnalyses,
        totalStorage: formatBytes(totalStorage)
      },
      recentActivity: {
        uploads: recentUploads,
        analyses: recentAnalyses
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Error fetching dashboard data' });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Admin or Super Admin
router.get('/users', verifyToken, isAdminOrSuperAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', role = '' } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (role) {
      query.role = role;
    }
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await User.countDocuments(query);
    
    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
});

// @route   GET /api/admin/users/:id
// @desc    Get user details with activity
// @access  Admin or Super Admin
router.get('/users/:id', verifyToken, isAdminOrSuperAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const uploads = await Upload.find({ user: req.params.id })
      .sort({ uploadedAt: -1 })
      .limit(10);
    
    const analyses = await Analysis.find({ user: req.params.id })
      .populate('upload', 'originalName')
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json({
      user,
      activity: {
        uploads,
        analyses
      }
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ message: 'Error fetching user details' });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user (activate/deactivate, change role)
// @access  Admin or Super Admin
router.put('/users/:id', verifyToken, isAdminOrSuperAdmin, async (req, res) => {
  try {
    const { isActive, role } = req.body;
    
    const updateData = {};
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (role && ['user', 'admin'].includes(role)) updateData.role = role;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ message: 'Error updating user' });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete user and all associated data
// @access  Admin or Super Admin
router.delete('/users/:id', verifyToken, isAdminOrSuperAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Delete all user's analyses
    await Analysis.deleteMany({ user: req.params.id });
    
    // Delete all user's uploads and files
    const uploads = await Upload.find({ user: req.params.id });
    for (const upload of uploads) {
      // Delete file from filesystem
      if (fs.existsSync(upload.filePath)) {
        fs.unlinkSync(upload.filePath);
      }
    }
    await Upload.deleteMany({ user: req.params.id });
    
    // Delete user
    await user.remove();
    
    res.json({ message: 'User and all associated data deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Error deleting user' });
  }
});

// @route   GET /api/admin/storage
// @desc    Get storage usage statistics
// @access  Admin or Super Admin
router.get('/storage', verifyToken, isAdminOrSuperAdmin, async (req, res) => {
  try {
    const storageByUser = await Upload.aggregate([
      {
        $group: {
          _id: '$user',
          totalSize: { $sum: '$fileSize' },
          fileCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          user: {
            name: '$user.name',
            email: '$user.email'
          },
          totalSize: 1,
          fileCount: 1
        }
      },
      {
        $sort: { totalSize: -1 }
      }
    ]);
    
    const totalStorage = storageByUser.reduce((sum, user) => sum + user.totalSize, 0);
    
    res.json({
      totalStorage: formatBytes(totalStorage),
      storageByUser: storageByUser.map(item => ({
        ...item,
        totalSize: formatBytes(item.totalSize)
      }))
    });
  } catch (error) {
    console.error('Error fetching storage statistics:', error);
    res.status(500).json({ message: 'Error fetching storage statistics' });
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
