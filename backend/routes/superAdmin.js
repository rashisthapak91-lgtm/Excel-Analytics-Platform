const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Upload = require('../models/Upload');
const Analysis = require('../models/Analysis');
const { verifyToken, isSuperAdmin } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');

// @route   GET /api/super-admin/dashboard
// @desc    Get super admin dashboard with enhanced statistics
// @access  Super Admin
router.get('/dashboard', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const superAdminUsers = await User.countDocuments({ role: 'super_admin' });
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
    
    // Get user activity stats for last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentUsers = await User.countDocuments({ 
      createdAt: { $gte: thirtyDaysAgo } 
    });
    const recentUploads = await Upload.countDocuments({ 
      uploadedAt: { $gte: thirtyDaysAgo } 
    });
    
    // Get top users by upload count
    const topUsers = await User.find()
      .select('name email uploadCount totalDataUsage lastLogin role')
      .sort({ uploadCount: -1 })
      .limit(5);
    
    // Get recent activity
    const recentActivities = await Upload.find()
      .populate('user', 'name email role')
      .sort({ uploadedAt: -1 })
      .limit(10);
    
    const recentAnalysesActivity = await Analysis.find()
      .populate('user', 'name email role')
      .populate('upload', 'originalName')
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json({
      statistics: {
        totalUsers,
        activeUsers,
        adminUsers,
        superAdminUsers,
        totalUploads,
        totalAnalyses,
        totalStorage: formatBytes(totalStorage),
        recentUsers,
        recentUploads
      },
      topUsers: topUsers.map(user => ({
        ...user.toObject(),
        totalDataUsage: formatBytes(user.totalDataUsage || 0)
      })),
      recentActivity: {
        uploads: recentActivities,
        analyses: recentAnalysesActivity
      }
    });
  } catch (error) {
    console.error('Super Admin dashboard error:', error);
    res.status(500).json({ message: 'Error fetching super admin dashboard data' });
  }
});

// @route   GET /api/super-admin/users
// @desc    Get all users with enhanced filtering and sorting
// @access  Super Admin
router.get('/users', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search = '', 
      role = '', 
      status = '',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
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
    
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    const users = await User.find(query)
      .select('-password')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await User.countDocuments(query);
    
    // Get additional stats for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const uploadCount = await Upload.countDocuments({ user: user._id });
        const analysisCount = await Analysis.countDocuments({ user: user._id });
        const totalStorage = await Upload.aggregate([
          { $match: { user: user._id } },
          { $group: { _id: null, total: { $sum: '$fileSize' } } }
        ]);
        
        return {
          ...user.toObject(),
          uploadCount,
          analysisCount,
          totalStorage: formatBytes(totalStorage[0]?.total || 0)
        };
      })
    );
    
    res.json({
      users: usersWithStats,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
});

// @route   GET /api/super-admin/users/:id/complete
// @desc    Get complete user details with all data
// @access  Super Admin
router.get('/users/:id/complete', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Get all uploads with full details
    const uploads = await Upload.find({ user: req.params.id })
      .sort({ uploadedAt: -1 });
    
    // Get all analyses with full details
    const analyses = await Analysis.find({ user: req.params.id })
      .populate('upload', 'originalName filename fileSize')
      .sort({ createdAt: -1 });
    
    // Calculate user statistics
    const totalStorage = uploads.reduce((sum, upload) => sum + upload.fileSize, 0);
    const chartTypes = analyses.reduce((acc, analysis) => {
      acc[analysis.chartType] = (acc[analysis.chartType] || 0) + 1;
      return acc;
    }, {});
    
    res.json({
      user: {
        ...user.toObject(),
        totalStorage: formatBytes(totalStorage)
      },
      activity: {
        uploads,
        analyses
      },
      statistics: {
        totalUploads: uploads.length,
        totalAnalyses: analyses.length,
        totalStorage: formatBytes(totalStorage),
        chartTypes
      }
    });
  } catch (error) {
    console.error('Error fetching complete user details:', error);
    res.status(500).json({ message: 'Error fetching user details' });
  }
});

// @route   POST /api/super-admin/users/:id/reset-password
// @desc    Reset user password
// @access  Super Admin
router.post('/users/:id/reset-password', [
  verifyToken,
  isSuperAdmin,
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { newPassword } = req.body;
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    user.password = newPassword;
    await user.save();
    
    res.json({
      message: 'Password reset successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ message: 'Error resetting user password' });
  }
});

// @route   PUT /api/super-admin/users/:id/role
// @desc    Update user role (including admin promotions)
// @access  Super Admin
router.put('/users/:id/role', [
  verifyToken,
  isSuperAdmin,
  body('role').isIn(['user', 'admin', 'super_admin']).withMessage('Invalid role')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({
      message: 'User role updated successfully',
      user
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({ message: 'Error updating user role' });
  }
});

// @route   POST /api/super-admin/users/bulk-actions
// @desc    Perform bulk actions on users
// @access  Super Admin
router.post('/users/bulk-actions', [
  verifyToken,
  isSuperAdmin,
  body('action').isIn(['activate', 'deactivate', 'delete']).withMessage('Invalid action'),
  body('userIds').isArray().withMessage('User IDs must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { action, userIds } = req.body;
    
    if (userIds.length === 0) {
      return res.status(400).json({ message: 'No users selected' });
    }
    
    let result;
    let message;
    
    switch (action) {
      case 'activate':
        result = await User.updateMany(
          { _id: { $in: userIds } },
          { isActive: true }
        );
        message = `${result.modifiedCount} users activated successfully`;
        break;
        
      case 'deactivate':
        result = await User.updateMany(
          { _id: { $in: userIds } },
          { isActive: false }
        );
        message = `${result.modifiedCount} users deactivated successfully`;
        break;
        
      case 'delete':
        // Delete associated data first
        await Analysis.deleteMany({ user: { $in: userIds } });
        
        // Delete uploads and files
        const uploads = await Upload.find({ user: { $in: userIds } });
        for (const upload of uploads) {
          if (fs.existsSync(upload.filePath)) {
            fs.unlinkSync(upload.filePath);
          }
        }
        await Upload.deleteMany({ user: { $in: userIds } });
        
        // Delete users
        result = await User.deleteMany({ _id: { $in: userIds } });
        message = `${result.deletedCount} users and their data deleted successfully`;
        break;
    }
    
    res.json({
      message,
      affected: result.modifiedCount || result.deletedCount
    });
  } catch (error) {
    console.error('Error performing bulk action:', error);
    res.status(500).json({ message: 'Error performing bulk action' });
  }
});

// @route   GET /api/super-admin/analytics/overview
// @desc    Get platform-wide analytics overview
// @access  Super Admin
router.get('/analytics/overview', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    // User growth over time (last 12 months)
    const userGrowth = await User.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      },
      {
        $limit: 12
      }
    ]);
    
    // Upload activity over time
    const uploadActivity = await Upload.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$uploadedAt' },
            month: { $month: '$uploadedAt' }
          },
          count: { $sum: 1 },
          totalSize: { $sum: '$fileSize' }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      },
      {
        $limit: 12
      }
    ]);
    
    // Chart type distribution
    const chartTypeDistribution = await Analysis.aggregate([
      {
        $group: {
          _id: '$chartType',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);
    
    // Most active users
    const mostActiveUsers = await User.aggregate([
      {
        $match: { role: 'user' }
      },
      {
        $sort: { uploadCount: -1 }
      },
      {
        $limit: 10
      },
      {
        $project: {
          name: 1,
          email: 1,
          uploadCount: 1,
          totalDataUsage: 1,
          lastLogin: 1,
          createdAt: 1
        }
      }
    ]);
    
    res.json({
      userGrowth,
      uploadActivity: uploadActivity.map(item => ({
        ...item,
        totalSize: formatBytes(item.totalSize)
      })),
      chartTypeDistribution,
      mostActiveUsers: mostActiveUsers.map(user => ({
        ...user,
        totalDataUsage: formatBytes(user.totalDataUsage || 0)
      }))
    });
  } catch (error) {
    console.error('Error fetching analytics overview:', error);
    res.status(500).json({ message: 'Error fetching analytics overview' });
  }
});

// @route   GET /api/super-admin/users/:id/files
// @desc    Get all files uploaded by a specific user
// @access  Super Admin
router.get('/users/:id/files', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const user = await User.findById(req.params.id).select('name email');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const uploads = await Upload.find({ user: req.params.id })
      .sort({ uploadedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Upload.countDocuments({ user: req.params.id });
    
    // Get analyses for each upload
    const uploadsWithAnalyses = await Promise.all(
      uploads.map(async (upload) => {
        const analyses = await Analysis.find({ upload: upload._id })
          .select('title chartType createdAt')
          .sort({ createdAt: -1 });
        
        return {
          ...upload.toObject(),
          analyses,
          fileSize: formatBytes(upload.fileSize)
        };
      })
    );
    
    res.json({
      user,
      uploads: uploadsWithAnalyses,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Error fetching user files:', error);
    res.status(500).json({ message: 'Error fetching user files' });
  }
});

// @route   POST /api/super-admin/export/user-data
// @desc    Export all data for a specific user
// @access  Super Admin
router.post('/export/user-data', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const { userId, format = 'json' } = req.body;
    
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }
    
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const uploads = await Upload.find({ user: userId });
    const analyses = await Analysis.find({ user: userId })
      .populate('upload', 'originalName filename');
    
    const exportData = {
      user: user.toObject(),
      uploads: uploads.map(upload => ({
        ...upload.toObject(),
        fileSize: formatBytes(upload.fileSize)
      })),
      analyses: analyses.map(analysis => analysis.toObject()),
      exportedAt: new Date(),
      exportedBy: req.user.email
    };
    
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="user_${userId}_data.json"`);
      res.json(exportData);
    } else {
      res.status(400).json({ message: 'Invalid export format' });
    }
  } catch (error) {
    console.error('Error exporting user data:', error);
    res.status(500).json({ message: 'Error exporting user data' });
  }
});

// @route   POST /api/super-admin/export/platform-report
// @desc    Export platform-wide usage report
// @access  Super Admin
router.post('/export/platform-report', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    
    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);
    
    const query = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};
    
    // Platform statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const totalUploads = await Upload.countDocuments(query);
    const totalAnalyses = await Analysis.countDocuments(query);
    
    // Storage statistics
    const storageStats = await Upload.aggregate([
      ...(Object.keys(dateFilter).length > 0 ? [{ $match: { uploadedAt: dateFilter } }] : []),
      {
        $group: {
          _id: null,
          totalStorage: { $sum: '$fileSize' },
          avgFileSize: { $avg: '$fileSize' }
        }
      }
    ]);
    
    // User activity summary
    const userActivity = await User.aggregate([
      {
        $project: {
          name: 1,
          email: 1,
          role: 1,
          uploadCount: 1,
          totalDataUsage: 1,
          isActive: 1,
          lastLogin: 1,
          createdAt: 1
        }
      },
      {
        $sort: { uploadCount: -1 }
      }
    ]);
    
    const reportData = {
      reportGenerated: new Date(),
      reportGeneratedBy: req.user.email,
      dateRange: {
        startDate: startDate || 'All time',
        endDate: endDate || 'All time'
      },
      platformStatistics: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        totalUploads,
        totalAnalyses,
        totalStorage: formatBytes(storageStats[0]?.totalStorage || 0),
        averageFileSize: formatBytes(storageStats[0]?.avgFileSize || 0)
      },
      userActivity: userActivity.map(user => ({
        ...user,
        totalDataUsage: formatBytes(user.totalDataUsage || 0)
      }))
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="platform_report_${Date.now()}.json"`);
    res.json(reportData);
  } catch (error) {
    console.error('Error generating platform report:', error);
    res.status(500).json({ message: 'Error generating platform report' });
  }
});

// @route   GET /api/super-admin/system/health
// @desc    Get system health and performance metrics
// @access  Super Admin
router.get('/system/health', verifyToken, isSuperAdmin, async (req, res) => {
  try {
    // Database stats
    const dbStats = await mongoose.connection.db.stats();
    
    // Collection stats
    const userStats = await User.collection.stats();
    const uploadStats = await Upload.collection.stats();
    const analysisStats = await Analysis.collection.stats();
    
    // Recent error logs (if you have error logging)
    const recentErrors = []; // Placeholder for error logging system
    
    res.json({
      database: {
        status: 'connected',
        totalSize: formatBytes(dbStats.dataSize),
        collections: dbStats.collections,
        objects: dbStats.objects
      },
      collections: {
        users: {
          count: userStats.count,
          size: formatBytes(userStats.size || 0)
        },
        uploads: {
          count: uploadStats.count,
          size: formatBytes(uploadStats.size || 0)
        },
        analyses: {
          count: analysisStats.count,
          size: formatBytes(analysisStats.size || 0)
        }
      },
      recentErrors,
      lastChecked: new Date()
    });
  } catch (error) {
    console.error('Error fetching system health:', error);
    res.status(500).json({ message: 'Error fetching system health' });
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
