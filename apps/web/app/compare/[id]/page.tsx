'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Loader2, Scale } from 'lucide-react';
import api from '@/lib/api';
import Navbar from '@/components/Navbar';
import ComparisonSummaryPanel from '@/components/compare/ComparisonSummaryPanel';
import DiffViewer from '@/components/compare/DiffViewer';

export default function ComparisonDetailPage() {
  const { id } = useParams();

  const { data: comparison, isLoading, error } = useQuery({
    queryKey: ['comparison', id],
    queryFn: () => api.get(`/api/comparisons/${id}`).then(res => res.data),
    refetchInterval: (data: any) => (data?.status === 'processing' ? 2000 : false)
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-saffron animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Loading comparison data...</p>
      </div>
    );
  }

  if (error || !comparison) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <p className="text-danger font-medium mb-4">Failed to load comparison</p>
        <Link href="/compare" className="btn-primary px-6">Go Back</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Navbar />
      
      <div className="pt-32 pb-20 max-w-7xl mx-auto px-6">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/compare/history" className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-navy hover:bg-gray-50 transition-colors border border-gray-100">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-gray-400 mb-1">
                <Scale className="w-4 h-4" /> Comparison Result
              </div>
              <h1 className="text-3xl font-heading font-bold text-navy flex items-center gap-3">
                {comparison.label_a} <span className="text-saffron text-lg">vs</span> {comparison.label_b}
              </h1>
            </div>
          </div>
          
          {comparison.status === 'processing' && (
            <div className="flex items-center gap-2 px-4 py-2 bg-saffron/10 text-saffron rounded-full text-sm font-bold border border-saffron/20">
              <Loader2 className="w-4 h-4 animate-spin" /> Processing AI Comparison...
            </div>
          )}
        </div>

        {comparison.status === 'done' && (
          <div className="space-y-12">
            <ComparisonSummaryPanel comparison={comparison} />
            
            <div>
              <h3 className="text-xl font-heading font-bold text-navy mb-6">Clause-by-Clause Breakdown</h3>
              <DiffViewer comparison={comparison} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
