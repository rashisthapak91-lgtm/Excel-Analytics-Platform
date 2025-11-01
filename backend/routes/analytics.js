const express = require('express');
const router = express.Router();
const Analysis = require('../models/Analysis');
const Upload = require('../models/Upload');
const { verifyToken } = require('../middleware/auth');
const { generateInsights } = require('../services/aiService');

// @route   POST /api/analytics/generate
// @desc    Generate chart from uploaded data
// @access  Private
router.post('/generate', verifyToken, async (req, res) => {
  try {
    const {
      uploadId,
      title,
      chartType,
      xAxis,
      yAxis,
      sheetName,
      chartConfig = {}
    } = req.body;

    // Validate upload exists and belongs to user
    const upload = await Upload.findOne({
      _id: uploadId,
      user: req.userId
    });

    if (!upload) {
      return res.status(404).json({ message: 'Upload not found' });
    }

    // Get data from specified sheet
    const sheetData = upload.data.processedData[sheetName || upload.data.sheets[0]];
    if (!sheetData) {
      return res.status(400).json({ message: 'Sheet not found' });
    }

    // Prepare chart data based on selected axes
    const xIndex = sheetData.headers.indexOf(xAxis);
    const yIndex = sheetData.headers.indexOf(yAxis);

    if (xIndex === -1 || yIndex === -1) {
      return res.status(400).json({ message: 'Invalid axis selection' });
    }

    // Extract data for chart
    const chartData = {
      labels: [],
      datasets: [{
        label: yAxis,
        data: [],
        backgroundColor: [],
        borderColor: [],
        borderWidth: 1
      }]
    };

    // Process data rows
    sheetData.data.forEach(row => {
      if (row[xIndex] !== undefined && row[yIndex] !== undefined) {
        chartData.labels.push(row[xIndex]);
        chartData.datasets[0].data.push(parseFloat(row[yIndex]) || 0);
      }
    });

    // Generate colors for charts
    const colors = generateChartColors(chartData.labels.length);
    chartData.datasets[0].backgroundColor = colors.background;
    chartData.datasets[0].borderColor = colors.border;

    // Create analysis record
    const analysis = new Analysis({
      user: req.userId,
      upload: uploadId,
      title,
      chartType,
      xAxis: { column: xAxis, label: xAxis },
      yAxis: { column: yAxis, label: yAxis },
      chartConfig,
      chartData
    });

    await analysis.save();

    // Add analysis to upload
    upload.analyses.push(analysis._id);
    await upload.save();

    res.status(201).json({
      message: 'Chart generated successfully',
      analysis: {
        id: analysis._id,
        title: analysis.title,
        chartType: analysis.chartType,
        chartData: analysis.chartData,
        xAxis: analysis.xAxis,
        yAxis: analysis.yAxis
      }
    });
  } catch (error) {
    console.error('Chart generation error:', error);
    res.status(500).json({ message: 'Error generating chart' });
  }
});

// @route   GET /api/analytics/user
// @desc    Get user's analyses
// @access  Private
router.get('/user', verifyToken, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    const analyses = await Analysis.find({ user: req.userId })
      .populate('upload', 'originalName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Analysis.countDocuments({ user: req.userId });

    res.json({
      analyses,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching analyses:', error);
    res.status(500).json({ message: 'Error fetching analyses' });
  }
});

// @route   GET /api/analytics/:id
// @desc    Get specific analysis
// @access  Private
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      user: req.userId
    }).populate('upload');

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    res.json(analysis);
  } catch (error) {
    console.error('Error fetching analysis:', error);
    res.status(500).json({ message: 'Error fetching analysis' });
  }
});

// @route   PUT /api/analytics/:id
// @desc    Update analysis configuration
// @access  Private
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { chartConfig, title } = req.body;

    const analysis = await Analysis.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { 
        chartConfig,
        title,
        updatedAt: Date.now()
      },
      { new: true }
    );

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    res.json({
      message: 'Analysis updated successfully',
      analysis
    });
  } catch (error) {
    console.error('Error updating analysis:', error);
    res.status(500).json({ message: 'Error updating analysis' });
  }
});

// @route   DELETE /api/analytics/:id
// @desc    Delete an analysis
// @access  Private
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Remove analysis from upload
    await Upload.findByIdAndUpdate(analysis.upload, {
      $pull: { analyses: analysis._id }
    });

    await analysis.remove();

    res.json({ message: 'Analysis deleted successfully' });
  } catch (error) {
    console.error('Error deleting analysis:', error);
    res.status(500).json({ message: 'Error deleting analysis' });
  }
});

// @route   POST /api/analytics/:id/export
// @desc    Export chart
// @access  Private
router.post('/:id/export', verifyToken, async (req, res) => {
  try {
    const { format, dataUrl } = req.body;

    const analysis = await Analysis.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Add export record
    analysis.exports.push({
      format,
      url: dataUrl,
      exportedAt: new Date()
    });

    await analysis.save();

    res.json({
      message: 'Chart exported successfully',
      format
    });
  } catch (error) {
    console.error('Error exporting chart:', error);
    res.status(500).json({ message: 'Error exporting chart' });
  }
});

// @route   POST /api/analytics/:id/insights
// @desc    Generate AI insights for analysis
// @access  Private
router.post('/:id/insights', verifyToken, async (req, res) => {
  try {
    const analysis = await Analysis.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Generate insights
    const insights = await generateInsights(analysis.chartData, analysis.chartType);
    
    // Update analysis with insights
    analysis.insights = insights;
    await analysis.save();

    res.json({
      message: 'Insights generated successfully',
      insights
    });
  } catch (error) {
    console.error('Error generating insights:', error);
    res.status(500).json({ message: 'Error generating insights' });
  }
});

// Helper function to generate chart colors
function generateChartColors(count) {
  const colors = {
    background: [],
    border: []
  };

  const baseColors = [
    'rgba(255, 99, 132, 0.6)',
    'rgba(54, 162, 235, 0.6)',
    'rgba(255, 206, 86, 0.6)',
    'rgba(75, 192, 192, 0.6)',
    'rgba(153, 102, 255, 0.6)',
    'rgba(255, 159, 64, 0.6)'
  ];

  const borderColors = [
    'rgba(255, 99, 132, 1)',
    'rgba(54, 162, 235, 1)',
    'rgba(255, 206, 86, 1)',
    'rgba(75, 192, 192, 1)',
    'rgba(153, 102, 255, 1)',
    'rgba(255, 159, 64, 1)'
  ];

  for (let i = 0; i < count; i++) {
    colors.background.push(baseColors[i % baseColors.length]);
    colors.border.push(borderColors[i % borderColors.length]);
  }

  return colors;
}

module.exports = router;
