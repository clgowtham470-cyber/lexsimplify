'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Scale } from 'lucide-react';
import CompareUpload from '@/components/compare/CompareUpload';
import Navbar from '@/components/Navbar';

export default function CompareStartPage() {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Navbar />
      
      <div className="pt-32 pb-20 max-w-7xl mx-auto px-6">
        <div className="mb-8 flex items-center gap-4">
          <Link href="/dashboard" className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-navy hover:bg-gray-50 transition-colors border border-gray-100">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-gray-400 mb-1">
              <Scale className="w-4 h-4" /> Compare Documents
            </div>
            <h1 className="text-3xl font-heading font-bold text-navy">Side-by-Side Analysis</h1>
          </div>
        </div>

        <CompareUpload />
      </div>
    </div>
  );
}
