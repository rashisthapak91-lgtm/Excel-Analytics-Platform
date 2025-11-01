// Optional AI service for generating insights
// This is a basic implementation - can be enhanced with proper OpenAI integration

const generateInsights = async (data, analysisType) => {
  try {
    // This is a mock implementation - replace with actual OpenAI API calls
    // if you have an API key and want to enable AI features
    
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your_openai_api_key_here') {
      return generateMockInsights(data, analysisType);
    }

    // Uncomment and modify below for actual OpenAI integration
    /*
    const OpenAI = require('openai');
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const prompt = `Analyze this ${analysisType} chart data and provide insights:
    Data: ${JSON.stringify(data, null, 2)}
    
    Please provide:
    1. Key trends and patterns
    2. Notable outliers or anomalies
    3. Business insights and recommendations
    4. Statistical observations
    
    Keep the response concise and actionable.`;

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
      temperature: 0.7,
    });

    const insights = response.choices[0].message.content;
    
    return {
      summary: insights,
      trends: extractTrends(insights),
      outliers: extractOutliers(data),
      aiGenerated: true
    };
    */
    
    return generateMockInsights(data, analysisType);
    
  } catch (error) {
    console.error('AI insight generation error:', error);
    return generateMockInsights(data, analysisType);
  }
};

// Mock insights generator for when OpenAI is not configured
const generateMockInsights = (data, analysisType) => {
  const dataPoints = data.datasets?.[0]?.data || [];
  const labels = data.labels || [];
  
  // Basic statistical analysis
  const total = dataPoints.reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
  const average = total / dataPoints.length;
  const max = Math.max(...dataPoints.map(val => parseFloat(val) || 0));
  const min = Math.min(...dataPoints.map(val => parseFloat(val) || 0));
  
  const maxIndex = dataPoints.findIndex(val => parseFloat(val) === max);
  const minIndex = dataPoints.findIndex(val => parseFloat(val) === min);
  
  const trends = [];
  const outliers = [];
  
  // Generate trend insights
  if (analysisType === 'line' && dataPoints.length > 3) {
    const firstHalf = dataPoints.slice(0, Math.floor(dataPoints.length / 2));
    const secondHalf = dataPoints.slice(Math.floor(dataPoints.length / 2));
    const firstAvg = firstHalf.reduce((sum, val) => sum + (parseFloat(val) || 0), 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + (parseFloat(val) || 0), 0) / secondHalf.length;
    
    if (secondAvg > firstAvg * 1.1) {
      trends.push("Data shows an upward trend in the second half");
    } else if (secondAvg < firstAvg * 0.9) {
      trends.push("Data shows a downward trend in the second half");
    } else {
      trends.push("Data remains relatively stable throughout");
    }
  }
  
  if (max > average * 2) {
    trends.push(`${labels[maxIndex] || 'One data point'} significantly outperforms others`);
  }
  
  // Identify outliers
  const threshold = average * 1.5;
  dataPoints.forEach((value, index) => {
    if (parseFloat(value) > threshold) {
      outliers.push(`${labels[index] || `Point ${index + 1}`} (${value}) is above average`);
    }
  });
  
  // Generate summary
  let summary = `This ${analysisType} chart shows ${dataPoints.length} data points with an average value of ${average.toFixed(2)}. `;
  summary += `The highest value is ${max} (${labels[maxIndex] || `Point ${maxIndex + 1}`}) and the lowest is ${min} (${labels[minIndex] || `Point ${minIndex + 1}`}). `;
  
  if (trends.length > 0) {
    summary += trends[0] + ". ";
  }
  
  if (outliers.length > 0) {
    summary += `There ${outliers.length === 1 ? 'is' : 'are'} ${outliers.length} notable outlier${outliers.length === 1 ? '' : 's'}.`;
  } else {
    summary += "The data distribution appears relatively consistent.";
  }
  
  return {
    summary,
    trends,
    outliers: outliers.slice(0, 3), // Limit to top 3 outliers
    aiGenerated: false
  };
};

const generateDataSummary = async (uploadData) => {
  try {
    const { headers, rows, processedData } = uploadData;
    
    let summary = `This dataset contains ${rows} rows and ${headers.length} columns. `;
    summary += `Available columns include: ${headers.join(', ')}. `;
    
    // Analyze data types
    const numericColumns = [];
    const textColumns = [];
    
    if (processedData && Object.keys(processedData).length > 0) {
      const firstSheet = Object.values(processedData)[0];
      if (firstSheet.data && firstSheet.data.length > 0) {
        const sampleRow = firstSheet.data[0];
        
        headers.forEach((header, index) => {
          const value = sampleRow[index];
          if (value && !isNaN(parseFloat(value))) {
            numericColumns.push(header);
          } else {
            textColumns.push(header);
          }
        });
      }
    }
    
    if (numericColumns.length > 0) {
      summary += `Numeric columns (${numericColumns.length}): ${numericColumns.join(', ')}. `;
    }
    
    if (textColumns.length > 0) {
      summary += `Text columns (${textColumns.length}): ${textColumns.join(', ')}. `;
    }
    
    summary += "This data is suitable for creating various chart types including bar charts, line charts, and scatter plots.";
    
    return {
      summary,
      recommendations: [
        numericColumns.length >= 2 ? "Create scatter plots to explore relationships between numeric variables" : null,
        textColumns.length > 0 && numericColumns.length > 0 ? "Use categorical columns for grouping in bar or pie charts" : null,
        rows > 20 ? "Consider filtering or aggregating data for clearer visualizations" : null,
      ].filter(Boolean),
      aiGenerated: false
    };
    
  } catch (error) {
    console.error('Data summary generation error:', error);
    return {
      summary: "Unable to generate data summary.",
      recommendations: [],
      aiGenerated: false
    };
  }
};

module.exports = {
  generateInsights,
  generateDataSummary
};
