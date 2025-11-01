import { useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { uploadFile, resetUpload } from '../store/slices/uploadSlice';

const Upload = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, uploadProgress, error, currentUpload } = useSelector((state) => state.upload);
  const fileInputRef = useRef(null);
  
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileSelect = (file) => {
    if (file) {
      // Validate file type
      const validTypes = [
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.oasis.opendocument.spreadsheet'
      ];
      
      const validExtensions = ['.xls', '.xlsx', '.ods'];
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
        alert('Please select a valid Excel file (.xls, .xlsx)');
        return;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        alert('File size must be less than 10MB');
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      const result = await dispatch(uploadFile(selectedFile)).unwrap();
      
      // Navigate to analytics page with the uploaded data
      navigate(`/analytics?upload=${result.upload.id}`);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setDragActive(false);
    dispatch(resetUpload());
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Upload Excel File</h1>
        <p className="mt-2 text-gray-600">
          Upload your Excel file to start analyzing and creating interactive charts.
        </p>
      </div>

      {/* Upload Area */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-8">
          {!selectedFile && !currentUpload ? (
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive
                  ? 'border-primary-400 bg-primary-50'
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <svg
                className="mx-auto h-16 w-16 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="mt-6">
                <h3 className="text-lg font-medium text-gray-900">
                  Drop your Excel file here, or{' '}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-primary-600 hover:text-primary-500 font-medium"
                  >
                    browse
                  </button>
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Supports .xls, .xlsx files up to 10MB
                </p>
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".xls,.xlsx,.ods"
                onChange={handleFileChange}
              />
            </div>
          ) : selectedFile && !isLoading && !currentUpload ? (
            <div className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-10 w-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">{selectedFile.name}</h3>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(selectedFile.size)} • Ready to upload
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleReset}
                  className="ml-4 text-gray-400 hover:text-gray-500"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
              
              <div className="flex space-x-4">
                <button
                  onClick={handleUpload}
                  disabled={isLoading}
                  className="flex-1 bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Upload & Analyze
                </button>
                <button
                  onClick={handleReset}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : isLoading ? (
            <div className="border border-gray-200 rounded-lg p-6">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
                <h3 className="mt-4 text-lg font-medium text-gray-900">
                  Uploading and processing your file...
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  This may take a few moments depending on file size.
                </p>
                
                <div className="mt-6">
                  <div className="bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">{uploadProgress}% complete</p>
                </div>
              </div>
            </div>
          ) : currentUpload ? (
            <div className="border border-green-200 bg-green-50 rounded-lg p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-green-800">Upload Successful!</h3>
                  <p className="text-sm text-green-600">
                    Your file has been processed and is ready for analysis.
                  </p>
                </div>
              </div>
              
              <div className="mt-6 bg-white rounded-md p-4">
                <h4 className="font-medium text-gray-900 mb-2">File Information:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Filename:</span>
                    <span className="ml-2 font-medium">{currentUpload.filename}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Size:</span>
                    <span className="ml-2 font-medium">{formatFileSize(currentUpload.fileSize)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Sheets:</span>
                    <span className="ml-2 font-medium">{currentUpload.sheets?.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Total Rows:</span>
                    <span className="ml-2 font-medium">{currentUpload.totalRows}</span>
                  </div>
                </div>
                
                {currentUpload.headers && (
                  <div className="mt-4">
                    <span className="text-gray-500">Available Columns:</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {currentUpload.headers.slice(0, 10).map((header, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                        >
                          {header}
                        </span>
                      ))}
                      {currentUpload.headers.length > 10 && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          +{currentUpload.headers.length - 10} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="mt-6 flex space-x-4">
                <button
                  onClick={() => navigate(`/analytics?upload=${currentUpload.id}`)}
                  className="bg-green-600 text-white py-2 px-6 rounded-md hover:bg-green-700"
                >
                  Start Analyzing
                </button>
                <button
                  onClick={handleReset}
                  className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Upload Another File
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Help Section */}
      <div className="mt-8 bg-blue-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-blue-900 mb-4">Getting Started</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-blue-600 font-bold text-lg">1</span>
            </div>
            <h4 className="font-medium text-blue-900 mb-2">Upload Your Data</h4>
            <p className="text-sm text-blue-700">
              Select or drag & drop your Excel file containing the data you want to analyze.
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-blue-600 font-bold text-lg">2</span>
            </div>
            <h4 className="font-medium text-blue-900 mb-2">Choose Chart Type</h4>
            <p className="text-sm text-blue-700">
              Select from various 2D and 3D chart types to best visualize your data.
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-blue-600 font-bold text-lg">3</span>
            </div>
            <h4 className="font-medium text-blue-900 mb-2">Customize & Export</h4>
            <p className="text-sm text-blue-700">
              Customize your charts and export them as PNG or PDF for presentations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
