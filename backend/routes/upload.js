const express = require('express');
const router = express.Router();
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const Upload = require('../models/Upload');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

// @route   POST /api/upload
// @desc    Upload and parse Excel file
// @access  Private
router.post('/', verifyToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    
    // Parse Excel file
    const workbook = xlsx.readFile(filePath);
    const sheetNames = workbook.SheetNames;
    const parsedData = {};
    const headers = [];
    let totalRows = 0;
    let totalColumns = 0;

    // Process each sheet
    sheetNames.forEach(sheetName => {
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (jsonData.length > 0) {
        // Extract headers from first row
        const sheetHeaders = jsonData[0];
        headers.push(...sheetHeaders.filter(h => h));
        
        // Store parsed data
        parsedData[sheetName] = {
          headers: sheetHeaders,
          data: jsonData.slice(1), // Skip header row
          rows: jsonData.length - 1,
          columns: sheetHeaders.length
        };
        
        totalRows += jsonData.length - 1;
        totalColumns = Math.max(totalColumns, sheetHeaders.length);
      }
    });

    // Create upload record
    const uploadRecord = new Upload({
      user: req.userId,
      filename: req.file.filename,
      originalName: req.file.originalname,
      fileSize: req.file.size,
      fileType: req.file.mimetype,
      filePath: req.file.path,
      data: {
        headers: [...new Set(headers)], // Unique headers
        rows: totalRows,
        columns: totalColumns,
        sheets: sheetNames,
        processedData: parsedData
      }
    });

    await uploadRecord.save();

    // Update user's upload count and data usage
    await User.findByIdAndUpdate(req.userId, {
      $inc: {
        uploadCount: 1,
        totalDataUsage: req.file.size
      }
    });

    res.status(200).json({
      message: 'File uploaded and parsed successfully',
      upload: {
        id: uploadRecord._id,
        filename: uploadRecord.originalName,
        fileSize: uploadRecord.fileSize,
        sheets: sheetNames,
        headers: uploadRecord.data.headers,
        totalRows: totalRows,
        totalColumns: totalColumns,
        data: parsedData
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    
    // Clean up file if error occurs
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file:', err);
      });
    }
    
    res.status(500).json({ 
      message: 'Error processing file',
      error: error.message 
    });
  }
});

// @route   GET /api/upload/history
// @desc    Get user's upload history
// @access  Private
router.get('/history', verifyToken, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const uploads = await Upload.find({ user: req.userId })
      .sort({ uploadedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-data.processedData'); // Exclude large data

    const total = await Upload.countDocuments({ user: req.userId });

    res.json({
      uploads,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching upload history:', error);
    res.status(500).json({ message: 'Error fetching upload history' });
  }
});

// @route   GET /api/upload/:id
// @desc    Get specific upload details
// @access  Private
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const upload = await Upload.findOne({
      _id: req.params.id,
      user: req.userId
    }).populate('analyses');

    if (!upload) {
      return res.status(404).json({ message: 'Upload not found' });
    }

    res.json(upload);
  } catch (error) {
    console.error('Error fetching upload:', error);
    res.status(500).json({ message: 'Error fetching upload details' });
  }
});

// @route   DELETE /api/upload/:id
// @desc    Delete an upload
// @access  Private
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const upload = await Upload.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!upload) {
      return res.status(404).json({ message: 'Upload not found' });
    }

    // Delete file from filesystem
    if (fs.existsSync(upload.filePath)) {
      fs.unlinkSync(upload.filePath);
    }

    // Update user's data usage
    await User.findByIdAndUpdate(req.userId, {
      $inc: {
        uploadCount: -1,
        totalDataUsage: -upload.fileSize
      }
    });

    // Delete upload record
    await upload.remove();

    res.json({ message: 'Upload deleted successfully' });
  } catch (error) {
    console.error('Error deleting upload:', error);
    res.status(500).json({ message: 'Error deleting upload' });
  }
});

module.exports = router;
