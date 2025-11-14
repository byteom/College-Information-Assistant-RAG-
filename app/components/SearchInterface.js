'use client';

import { useState } from 'react';

export default function SearchInterface() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all'); // 'all' means search all categories
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'general', label: 'General Information' },
    { value: 'admission', label: 'Admission' },
    { value: 'faculty', label: 'Faculty' },
    { value: 'academics', label: 'Academics' },
    { value: 'fees', label: 'Fees' },
    { value: 'leaves', label: 'Leaves & Attendance' },
    { value: 'exams', label: 'Examinations' },
    { value: 'events', label: 'Events' },
    { value: 'placement', label: 'Placement' },
  ];

  const exampleQuestions = [
    'Which teacher teaches Mathematics?',
    'What is the admission fee?',
    'How to apply for duty leave?',
    'What are the exam dates?',
    'Where is the library located?',
  ];

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setError('Please enter a question');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query,
          category: category,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Search failed');
      }

      setResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Form */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category (Optional - helps filter relevant documents)
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    category === cat.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  disabled={loading}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ask Your Question
            </label>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Which teacher teaches Mathematics? What is the admission fee?"
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none text-base"
              disabled={loading}
            />
            {category !== 'all' && (
              <p className="text-xs text-gray-500 mt-1">
                Searching in: <span className="font-medium">{categories.find(c => c.value === category)?.label}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium text-base"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Searching...
              </span>
            ) : (
              'Search'
            )}
          </button>
        </form>

        {/* Example Questions */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm font-medium text-gray-700 mb-3">Example Questions:</p>
          <div className="flex flex-wrap gap-2">
            {exampleQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => setQuery(question)}
                className="text-sm text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                {question}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      {results && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Answer</h3>
              {results.categoryLabel && (
                <p className="text-xs text-gray-500 mt-1">
                  Searched in: <span className="font-medium">{results.categoryLabel}</span>
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-1">
              {results.hasFileSearchResults === false && (
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full font-medium">
                  ⚠️ Not from documents
                </span>
              )}
              {results.hasFileSearchResults === true && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full font-medium">
                  ✓ From documents
                </span>
              )}
            </div>
          </div>
          <div className="prose max-w-none">
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{results.response}</p>
          </div>
          
          {results.groundingMetadata && results.groundingMetadata.groundingChunks && results.groundingMetadata.groundingChunks.length > 0 && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Sources</h4>
              <div className="space-y-2">
                {results.groundingMetadata.groundingChunks
                  .filter(chunk => chunk.fileSearch) // Only show file search sources
                  .map((chunk, index) => (
                    <div key={index} className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                      <p className="font-medium text-gray-900">
                        {chunk.fileSearch?.file?.displayName || 'Source'}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}
          
          {(!results.groundingMetadata || !results.groundingMetadata.groundingChunks || results.groundingMetadata.groundingChunks.length === 0) && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg text-sm">
                <p className="font-medium mb-1">⚠️ No document sources found</p>
                <p>This answer may not be based on uploaded documents. Please verify with college administration.</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
