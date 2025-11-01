import { useState, useEffect } from 'react';
import superAdminService from '../services/superAdminService';

const UserDetailModal = ({ userId, onClose }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchUserData();
  }, [userId]);

  const fetchUserData = async () => {
    try {
      const response = await superAdminService.getUserComplete(userId);
      setUserData(response);
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportUserData = async () => {
    try {
      const response = await superAdminService.exportUserData(userId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `user_${userId}_data.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Failed to export user data:', error);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-4/5 max-w-4xl shadow-lg rounded-md bg-white">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-4/5 max-w-4xl shadow-lg rounded-md bg-white">
          <div className="text-center">
            <p className="text-red-600">Failed to load user data</p>
            <button
              onClick={onClose}
              className="mt-4 px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-4/5 max-w-6xl shadow-lg rounded-md bg-white max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{userData.user.name}</h2>
            <p className="text-gray-600">{userData.user.email}</p>
            <div className="flex items-center space-x-4 mt-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                userData.user.role === 'super_admin' 
                  ? 'bg-purple-100 text-purple-800' 
                  : userData.user.role === 'admin' 
                  ? 'bg-red-100 text-red-800' 
                  : 'bg-blue-100 text-blue-800'
              }`}>
                {userData.user.role.replace('_', ' ')}
              </span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                userData.user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {userData.user.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={handleExportUserData}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Export Data
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
            >
              Close
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {['overview', 'uploads', 'analytics'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* User Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-xl font-bold text-gray-900">{userData.statistics.totalUploads}</div>
                <div className="text-sm text-gray-500">Total Uploads</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-xl font-bold text-gray-900">{userData.statistics.totalAnalyses}</div>
                <div className="text-sm text-gray-500">Total Charts</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-xl font-bold text-gray-900">{userData.statistics.totalStorage}</div>
                <div className="text-sm text-gray-500">Total Storage</div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="text-xl font-bold text-gray-900">
                  {userData.user.lastLogin ? new Date(userData.user.lastLogin).toLocaleDateString() : 'Never'}
                </div>
                <div className="text-sm text-gray-500">Last Login</div>
              </div>
            </div>

            {/* Chart Types Used */}
            {Object.keys(userData.statistics.chartTypes).length > 0 && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">Chart Types Used</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(userData.statistics.chartTypes).map(([type, count]) => (
                    <div key={type} className="text-center">
                      <div className="text-lg font-bold text-primary-600">{count}</div>
                      <div className="text-xs text-gray-500 capitalize">{type}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Account Details */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Account Details</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-500">User ID:</label>
                  <div className="font-mono text-sm">{userData.user._id}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Member Since:</label>
                  <div className="text-sm">{new Date(userData.user.createdAt).toLocaleDateString()}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Total Data Usage:</label>
                  <div className="text-sm">{userData.user.totalStorage}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-500">Upload Count:</label>
                  <div className="text-sm">{userData.user.uploadCount || 0}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Uploads Tab */}
        {activeTab === 'uploads' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-medium text-gray-900">Uploaded Files</h4>
              <span className="text-sm text-gray-500">{userData.activity.uploads.length} files</span>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {userData.activity.uploads.map((upload) => (
                <div key={upload._id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900">{upload.originalName}</h5>
                      <div className="text-sm text-gray-500 mt-1">
                        <span>Size: {upload.fileSize || 'Unknown'}</span>
                        <span className="mx-2">•</span>
                        <span>Uploaded: {new Date(upload.uploadedAt).toLocaleDateString()}</span>
                        <span className="mx-2">•</span>
                        <span>Sheets: {upload.data?.sheets?.length || 0}</span>
                      </div>
                      {upload.data?.headers && (
                        <div className="mt-2">
                          <span className="text-xs text-gray-500">Columns: </span>
                          <span className="text-xs text-gray-700">
                            {upload.data.headers.slice(0, 5).join(', ')}
                            {upload.data.headers.length > 5 && ` +${upload.data.headers.length - 5} more`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-medium text-gray-900">Generated Charts</h4>
              <span className="text-sm text-gray-500">{userData.activity.analyses.length} charts</span>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {userData.activity.analyses.map((analysis) => (
                <div key={analysis._id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900">{analysis.title}</h5>
                      <div className="text-sm text-gray-500 mt-1">
                        <span className="capitalize">{analysis.chartType} Chart</span>
                        <span className="mx-2">•</span>
                        <span>Created: {new Date(analysis.createdAt).toLocaleDateString()}</span>
                        {analysis.upload && (
                          <>
                            <span className="mx-2">•</span>
                            <span>From: {analysis.upload.originalName}</span>
                          </>
                        )}
                      </div>
                      {analysis.xAxis && analysis.yAxis && (
                        <div className="mt-2 text-xs text-gray-600">
                          X: {analysis.xAxis.label || analysis.xAxis.column} | 
                          Y: {analysis.yAxis.label || analysis.yAxis.column}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserDetailModal;
