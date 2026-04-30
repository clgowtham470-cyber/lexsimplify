'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { documentsApi } from '@/lib/api';
import { FileText, Calendar, AlertTriangle, ChevronRight, Loader2, Database } from 'lucide-react';
import Link from 'next/link';
import { useSettings } from '@/contexts/SettingsContext';

export default function DocumentsTab() {
  const { closeSettings } = useSettings();
  const { data, isLoading } = useQuery({
    queryKey: ['documents-mini'],
    queryFn: () => documentsApi.list(1, 5).then(r => r.data),
  });

  const docs = data?.documents || [];
  const totalDocs = data?.total || 0;
  const storageLimit = 50; // MB
  const estimatedStorage = (totalDocs * 0.5).toFixed(1); // Mock 0.5MB per doc
  const storagePercent = Math.min((Number(estimatedStorage) / storageLimit) * 100, 100);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="p-5 bg-gradient-to-br from-navy to-navy-800 rounded-2xl text-white shadow-xl shadow-navy/20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Database className="w-5 h-5 text-saffron" />
            </div>
            <div>
              <h4 className="text-sm font-bold">Storage Usage</h4>
              <p className="text-[10px] text-white/60">Estimated space for analysis data</p>
            </div>
          </div>
          <span className="text-xs font-bold text-saffron">{estimatedStorage} / {storageLimit} MB</span>
        </div>
        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
          <div 
            className="h-full bg-saffron transition-all duration-1000 ease-out" 
            style={{ width: `${storagePercent}%` }} 
          />
        </div>
        <p className="mt-3 text-[10px] text-white/50 text-center italic">
          High-resolution document data takes up more space.
        </p>
      </section>

      <section>
        <Link 
          href="/compare/history"
          onClick={closeSettings}
          className="flex items-center justify-between p-4 bg-saffron/10 border border-saffron/20 rounded-2xl hover:bg-saffron/20 transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-xl shadow-sm text-saffron group-hover:scale-110 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-navy">My Comparisons</h4>
              <p className="text-[11px] text-gray-500">View side-by-side document analysis</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-saffron group-hover:translate-x-1 transition-transform" />
        </Link>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-bold text-navy flex items-center gap-2">
            <FileText className="w-4 h-4" /> Recent Analysis
          </h4>
          <Link 
            href="/dashboard" 
            onClick={closeSettings}
            className="text-[11px] font-bold text-saffron hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="space-y-2">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-gray-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-medium">Loading documents...</span>
            </div>
          ) : docs.length > 0 ? (
            docs.map((doc: any) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                onClick={closeSettings}
                className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-100 rounded-xl hover:bg-white hover:border-saffron/30 hover:shadow-md transition-all group"
              >
                <div className="p-2 bg-white rounded-lg shadow-sm group-hover:scale-110 transition-transform">
                  <FileText className="w-4 h-4 text-navy" />
                </div>
                <div className="flex-1 min-w-0">
                  <h5 className="text-[13px] font-bold text-navy truncate">{doc.original_filename}</h5>
                  <div className="flex items-center gap-3 text-[10px] text-gray-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {new Date(doc.created_at).toLocaleDateString()}
                    </span>
                    {doc.red_flag_count > 0 && (
                      <span className="flex items-center gap-1 text-danger font-bold">
                        <AlertTriangle className="w-3 h-3" /> {doc.red_flag_count} Flags
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-saffron group-hover:translate-x-0.5 transition-all" />
              </Link>
            ))
          ) : (
            <div className="py-12 text-center bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
              <FileText className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-xs text-gray-400 font-medium">No documents analyzed yet.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
