'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState(null);
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [displayName, setDisplayName] = useState('');
  const [category, setCategory] = useState('general');
  const [uploadMode, setUploadMode] = useState('single'); // 'single' or 'bulk'
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bulkResults, setBulkResults] = useState(null);
  const router = useRouter();

  useEffect(() => {
    checkAdmin();
  }, []);

  const checkAdmin = async () => {
    try {
      const response = await fetch('/api/admin/check');
      const data = await response.json();
      if (!data.isAdmin) {
        router.push('/admin/login');
      } else {
        setIsAdmin(true);
      }
    } catch (err) {
      router.push('/admin/login');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' });
    router.push('/admin/login');
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (uploadMode === 'bulk') {
      setFiles(selectedFiles);
      setError('');
    } else {
      if (selectedFiles[0]) {
        setFile(selectedFiles[0]);
        setDisplayName(selectedFiles[0].name);
        setError('');
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (uploadMode === 'bulk') {
      if (files.length === 0) {
        setError('Please select at least one file');
        return;
      }
      await handleBulkUpload();
    } else {
      if (!file) {
        setError('Please select a file');
        return;
      }
      await handleSingleUpload();
    }
  };

  const handleSingleUpload = async () => {
    setUploading(true);
    setError('');
    setSuccess('');
    setBulkResults(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('displayName', displayName || file.name);
      formData.append('category', category);

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setSuccess('File uploaded successfully!');
      setFile(null);
      setDisplayName('');
      setCategory('general');
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleBulkUpload = async () => {
    setUploading(true);
    setError('');
    setSuccess('');
    setBulkResults(null);
    setUploadProgress({});

    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('files', file);
      });
      formData.append('category', category);

      const response = await fetch('/api/admin/upload-bulk', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Bulk upload failed');
      }

      setBulkResults(data);
      setSuccess(data.message);
      setFiles([]);
      
      setTimeout(() => {
        setSuccess('');
        setBulkResults(null);
      }, 10000);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress({});
    }
  };

  if (isAdmin === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Upload Documents</h2>

          {/* Upload Mode Toggle */}
          <div className="mb-6">
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setUploadMode('single');
                  setFile(null);
                  setFiles([]);
                  setError('');
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  uploadMode === 'single'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Single Upload
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('bulk');
                  setFile(null);
                  setFiles([]);
                  setError('');
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  uploadMode === 'bulk'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Bulk Upload
              </button>
            </div>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                disabled={uploading}
              >
                <option value="general">General Information</option>
                <option value="admission">Admission</option>
                <option value="faculty">Faculty</option>
                <option value="academics">Academics</option>
                <option value="fees">Fees</option>
                <option value="leaves">Leaves & Attendance</option>
                <option value="exams">Examinations</option>
                <option value="events">Events</option>
                <option value="placement">Placement</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {uploadMode === 'bulk' ? 'Files (Select Multiple)' : 'File'}
              </label>
              <input
                type="file"
                onChange={handleFileChange}
                multiple={uploadMode === 'bulk'}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                disabled={uploading}
              />
              {uploadMode === 'bulk' && files.length > 0 && (
                <div className="mt-2 text-sm text-gray-600">
                  {files.length} file(s) selected
                </div>
              )}
            </div>

            {uploadMode === 'single' && file && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Display Name (optional)
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={file.name}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  disabled={uploading}
                />
              </div>
            )}

            {uploadMode === 'bulk' && files.length > 0 && (
              <div className="border border-gray-200 rounded-lg p-4 max-h-60 overflow-y-auto">
                <p className="text-sm font-medium text-gray-700 mb-2">Selected Files:</p>
                <ul className="space-y-1">
                  {files.map((file, index) => (
                    <li key={index} className="text-sm text-gray-600 flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                {success}
              </div>
            )}

            {/* Bulk Upload Results */}
            {bulkResults && (
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">
                  Upload Results ({bulkResults.summary.successful}/{bulkResults.summary.total} successful)
                </h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {bulkResults.results.map((result, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-2 rounded ${
                        result.success ? 'bg-green-50' : 'bg-red-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {result.success ? (
                          <svg className="w-5 h-5 text-green-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5 text-red-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                        )}
                        <span className="text-sm text-gray-700 truncate">{result.fileName}</span>
                      </div>
                      {result.success && result.file.compressionRatio && (
                        <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                          Compressed: {result.file.compressionRatio}
                        </span>
                      )}
                      {!result.success && (
                        <span className="text-xs text-red-600 ml-2 flex-shrink-0">{result.error}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || (uploadMode === 'single' && !file) || (uploadMode === 'bulk' && files.length === 0)}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {uploading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {uploadMode === 'bulk' ? `Uploading ${files.length} files...` : 'Uploading...'}
                </span>
              ) : (
                uploadMode === 'bulk' ? `Upload ${files.length} File(s)` : 'Upload Document'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

