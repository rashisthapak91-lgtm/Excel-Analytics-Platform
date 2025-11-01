const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  upload: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Upload',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  chartType: {
    type: String,
    enum: ['bar', 'line', 'pie', 'scatter', 'area', 'column3d', 'bar3d', 'pie3d'],
    required: true
  },
  xAxis: {
    column: String,
    label: String
  },
  yAxis: {
    column: String,
    label: String
  },
  chartConfig: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  chartData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  insights: {
    summary: String,
    trends: [String],
    outliers: [String],
    aiGenerated: Boolean
  },
  exports: [{
    format: {
      type: String,
      enum: ['png', 'pdf', 'svg']
    },
    url: String,
    exportedAt: Date
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

analysisSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Analysis', analysisSchema);
