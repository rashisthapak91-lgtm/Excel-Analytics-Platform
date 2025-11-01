import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { generateChart, getUserAnalyses, getAnalysisDetails, exportChart } from '../store/slices/analyticsSlice';
import { getUploadDetails } from '../store/slices/uploadSlice';
import ChartComponent from '../components/ChartComponent';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const Analytics = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { currentAnalysis, analyses, isLoading, error } = useSelector((state) => state.analytics);
  const { currentUpload } = useSelector((state) => state.upload);

  const [formData, setFormData] = useState({
    title: '',
    chartType: 'bar',
    xAxis: '',
    yAxis: '',
    sheetName: ''
  });

  const [isCreating, setIsCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    const uploadId = searchParams.get('upload');
    
    if (id) {
      // Viewing specific analysis
      dispatch(getAnalysisDetails(id));
      setIsCreating(false);
    } else if (uploadId) {
      // Creating new analysis from upload
      dispatch(getUploadDetails(uploadId));
      setIsCreating(true);
      setShowCreateForm(true);
    } else {
      // Browse all analyses
      dispatch(getUserAnalyses());
      setIsCreating(false);
      setShowCreateForm(false);
    }
  }, [id, searchParams, dispatch]);

  useEffect(() => {
    if (currentUpload && isCreating) {
      setFormData(prev => ({
        ...prev,
        sheetName: currentUpload.data?.sheets?.[0] || ''
      }));
    }
  }, [currentUpload, isCreating]);

  const handleCreateChart = async (e) => {
    e.preventDefault();
    
    if (!currentUpload || !formData.xAxis || !formData.yAxis) {
      alert('Please select both X and Y axes');
      return;
    }

    try {
      const chartData = {
        uploadId: currentUpload._id,
        title: formData.title || `${formData.chartType} Chart`,
        chartType: formData.chartType,
        xAxis: formData.xAxis,
        yAxis: formData.yAxis,
        sheetName: formData.sheetName
      };

      const result = await dispatch(generateChart(chartData)).unwrap();
      navigate(`/analytics/${result.analysis.id}`);
    } catch (error) {
      console.error('Failed to create chart:', error);
    }
  };

  const handleExportChart = async (format) => {
    if (!currentAnalysis) return;

    try {
      const chartElement = document.getElementById('chart-container');
      if (!chartElement) return;

      if (format === 'png') {
        const canvas = await html2canvas(chartElement);
        const dataURL = canvas.toDataURL('image/png');
        
        // Create download link
        const link = document.createElement('a');
        link.download = `${currentAnalysis.title || 'chart'}.png`;
        link.href = dataURL;
        link.click();

        // Save export record
        dispatch(exportChart({
          analysisId: currentAnalysis._id,
          format: 'png',
          dataUrl: dataURL
        }));
      } else if (format === 'pdf') {
        const canvas = await html2canvas(chartElement);
        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF();
        const imgWidth = 210;
        const pageHeight = 295;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        
        let position = 0;
        
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        
        pdf.save(`${currentAnalysis.title || 'chart'}.pdf`);

        // Save export record
        dispatch(exportChart({
          analysisId: currentAnalysis._id,
          format: 'pdf',
          dataUrl: imgData
        }));
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const chartTypes = [
    { value: 'bar', label: 'Bar Chart', icon: '📊' },
    { value: 'line', label: 'Line Chart', icon: '📈' },
    { value: 'pie', label: 'Pie Chart', icon: '🥧' },
    { value: 'scatter', label: 'Scatter Plot', icon: '⚫' },
    { value: 'area', label: 'Area Chart', icon: '🏔️' },
    { value: 'column3d', label: '3D Column', icon: '🏢' },
    { value: 'bar3d', label: '3D Bar', icon: '📊' },
    { value: 'pie3d', label: '3D Pie', icon: '🥧' }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          {id ? 'Chart Analysis' : isCreating ? 'Create Chart' : 'Analytics Dashboard'}
        </h1>
        <p className="mt-2 text-gray-600">
          {id ? 'View and export your chart analysis' : 
           isCreating ? 'Create interactive charts from your uploaded data' : 
           'Browse all your chart analyses'}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Create Chart Form */}
      {showCreateForm && currentUpload && (
        <div className="bg-white shadow rounded-lg mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Create New Chart</h2>
            <p className="text-sm text-gray-500">
              Data from: {currentUpload.originalName}
            </p>
          </div>
          
          <form onSubmit={handleCreateChart} className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chart Title
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  placeholder="Enter chart title"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sheet
                </label>
                <select
                  value={formData.sheetName}
                  onChange={(e) => setFormData({...formData, sheetName: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                >
                  {currentUpload.data?.sheets?.map((sheet) => (
                    <option key={sheet} value={sheet}>{sheet}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Chart Type
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {chartTypes.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({...formData, chartType: type.value})}
                    className={`p-3 border rounded-lg text-center transition-colors ${
                      formData.chartType === type.value
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="text-2xl mb-1">{type.icon}</div>
                    <div className="text-xs font-medium">{type.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  X-Axis Column
                </label>
                <select
                  value={formData.xAxis}
                  onChange={(e) => setFormData({...formData, xAxis: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  required
                >
                  <option value="">Select column</option>
                  {currentUpload.data?.headers?.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Y-Axis Column
                </label>
                <select
                  value={formData.yAxis}
                  onChange={(e) => setFormData({...formData, yAxis: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  required
                >
                  <option value="">Select column</option>
                  {currentUpload.data?.headers?.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => navigate('/analytics')}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                {isLoading ? 'Creating...' : 'Create Chart'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Single Analysis */}
      {id && currentAnalysis && (
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium text-gray-900">{currentAnalysis.title}</h2>
                <p className="text-sm text-gray-500">
                  {currentAnalysis.chartType} • Created {new Date(currentAnalysis.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleExportChart('png')}
                  className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                >
                  Export PNG
                </button>
                <button
                  onClick={() => handleExportChart('pdf')}
                  className="px-4 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700"
                >
                  Export PDF
                </button>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div id="chart-container" className="w-full h-96">
              <ChartComponent
                data={currentAnalysis.chartData}
                type={currentAnalysis.chartType}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    title: {
                      display: true,
                      text: currentAnalysis.title
                    },
                    legend: {
                      display: true,
                      position: 'top'
                    }
                  }
                }}
              />
            </div>
            
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Chart Information</h4>
                <div className="space-y-1 text-sm">
                  <div><span className="text-gray-500">Type:</span> {currentAnalysis.chartType}</div>
                  <div><span className="text-gray-500">X-Axis:</span> {currentAnalysis.xAxis?.column}</div>
                  <div><span className="text-gray-500">Y-Axis:</span> {currentAnalysis.yAxis?.column}</div>
                </div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Data Points</h4>
                <div className="text-2xl font-bold text-primary-600">
                  {currentAnalysis.chartData?.labels?.length || 0}
                </div>
                <div className="text-sm text-gray-500">Total data points</div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Exports</h4>
                <div className="text-2xl font-bold text-green-600">
                  {currentAnalysis.exports?.length || 0}
                </div>
                <div className="text-sm text-gray-500">Times exported</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Browse All Analyses */}
      {!id && !isCreating && analyses && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">Your Charts</h2>
            <button
              onClick={() => navigate('/upload')}
              className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
            >
              Create New Chart
            </button>
          </div>
          
          {analyses.length === 0 ? (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No charts yet</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by uploading an Excel file and creating your first chart.</p>
              <div className="mt-6">
                <button
                  onClick={() => navigate('/upload')}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
                >
                  Upload File
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {analyses.map((analysis) => (
                <div key={analysis._id} className="bg-white shadow rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-gray-900">{analysis.title}</h3>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                        {analysis.chartType}
                      </span>
                    </div>
                    
                    <div className="space-y-2 text-sm text-gray-500 mb-4">
                      <div><span className="font-medium">Source:</span> {analysis.upload?.originalName}</div>
                      <div><span className="font-medium">Created:</span> {new Date(analysis.createdAt).toLocaleDateString()}</div>
                      <div><span className="font-medium">Data Points:</span> {analysis.chartData?.labels?.length || 0}</div>
                    </div>
                    
                    <button
                      onClick={() => navigate(`/analytics/${analysis._id}`)}
                      className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 transition-colors"
                    >
                      View Chart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Analytics;
