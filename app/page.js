'use client';

import { useState } from 'react';
import SearchInterface from './components/SearchInterface';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl font-semibold text-gray-900 mb-2">
              College Information Assistant
            </h1>
            <p className="text-gray-600 text-sm sm:text-base">
              Ask any question about our college - admissions, faculty, fees, and more
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SearchInterface />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-600">
            Need help? Contact the administration office.
          </p>
        </div>
      </footer>
    </div>
  );
}
