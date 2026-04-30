'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Scale, Calendar, AlertTriangle, ArrowRight, Loader2, ArrowLeft } from 'lucide-react';
import api from '@/lib/api';
import Navbar from '@/components/Navbar';

export default function ComparisonHistoryPage() {
  const { data: comparisons, isLoading } = useQuery({
    queryKey: ['comparisons'],
    queryFn: () => api.get('/api/comparisons').then(res => res.data)
  });

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Navbar />
      
      <div className="pt-32 pb-20 max-w-7xl mx-auto px-6">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-navy hover:bg-gray-50 transition-colors border border-gray-100">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-3xl font-heading font-bold text-navy">Comparison History</h1>
              <p className="text-gray-500 text-sm mt-1">Review your past document comparisons</p>
            </div>
          </div>
          
          <Link href="/compare" className="btn-primary px-6 py-2.5 text-sm">
            New Comparison
          </Link>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-saffron animate-spin mb-4" />
            <p className="text-gray-500">Loading history...</p>
          </div>
        ) : comparisons?.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {comparisons.map((comp: any) => (
              <Link 
                key={comp.id} 
                href={`/compare/${comp.id}`}
                className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:border-saffron/30 transition-all group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                    comp.status === 'done' ? 'bg-safe/10 text-safe' : 
                    comp.status === 'processing' ? 'bg-amber-100 text-amber-700' : 'bg-danger/10 text-danger'
                  }`}>
                    {comp.status}
                  </div>
                  <div className="text-xs text-gray-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {new Date(comp.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-gray-300"></div>
                    <span className="font-bold text-navy text-sm truncate">{comp.label_a}</span>
                  </div>
                  <div className="pl-1 border-l-2 border-dashed border-gray-200 ml-1 h-3"></div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-saffron"></div>
                    <span className="font-bold text-navy text-sm truncate">{comp.label_b}</span>
                  </div>
                </div>

                {comp.status === 'done' && (
                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs font-bold">
                      {comp.fairness_delta && (
                        <span className={
                          comp.fairness_delta === 'more_fair' ? 'text-safe' :
                          comp.fairness_delta === 'less_fair' ? 'text-danger' : 'text-gray-500'
                        }>
                          {comp.fairness_delta.replace('_', ' ').toUpperCase()}
                        </span>
                      )}
                      {comp.new_red_flag_count > 0 && (
                        <span className="text-danger flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> {comp.new_red_flag_count} New Risks
                        </span>
                      )}
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-saffron group-hover:translate-x-1 transition-all" />
                  </div>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-[32px] border border-dashed border-gray-200">
            <Scale className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h3 className="text-xl font-heading font-bold text-navy mb-2">No comparisons yet</h3>
            <p className="text-gray-500 mb-6">Upload two versions of a document to see exactly what changed.</p>
            <Link href="/compare" className="btn-primary px-8">
              Start Comparing
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
