'use client';

import React from 'react';
import { ShieldCheck, AlertOctagon, MinusCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import CompareExportButton from './CompareExportButton';

interface SummaryPanelProps {
  comparison: any;
}

export default function ComparisonSummaryPanel({ comparison }: SummaryPanelProps) {
  const isMoreFair = comparison.fairness_delta === 'more_fair';
  const isLessFair = comparison.fairness_delta === 'less_fair';
  const isNeutral = comparison.fairness_delta === 'neutral';

  return (
    <div className="bg-white rounded-[32px] p-8 shadow-xl shadow-navy/5 border border-gray-100">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="flex-1">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider mb-4 border border-gray-100 bg-gray-50 text-gray-500">
            Executive Summary
          </div>
          
          <h2 className="text-2xl font-heading font-bold text-navy mb-4">
            How does {comparison.label_b} compare to the original?
          </h2>
          
          <p className="text-gray-600 leading-relaxed text-sm md:text-base">
            {comparison.change_summary || 'Our AI is analyzing the overall changes. Detailed clause breakdown is below.'}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px] p-4 bg-danger/5 border border-danger/20 rounded-2xl">
              <div className="text-danger font-bold text-2xl mb-1">{comparison.new_red_flag_count}</div>
              <div className="text-xs font-bold text-danger/80 uppercase tracking-wider">New Red Flags</div>
            </div>
            <div className="flex-1 min-w-[200px] p-4 bg-safe/5 border border-safe/20 rounded-2xl">
              <div className="text-safe font-bold text-2xl mb-1">{comparison.removed_red_flag_count}</div>
              <div className="text-xs font-bold text-safe/80 uppercase tracking-wider">Resolved Red Flags</div>
            </div>
          </div>
        </div>

        <div className="w-full md:w-[340px] space-y-6">
          <div className={`p-6 rounded-2xl border-2 ${
            isMoreFair ? 'bg-safe/5 border-safe/30' :
            isLessFair ? 'bg-danger/5 border-danger/30' :
            'bg-gray-50 border-gray-200'
          }`}>
            <div className="flex items-center gap-3 mb-3">
              {isMoreFair && <div className="p-2 bg-safe text-white rounded-xl"><ShieldCheck className="w-6 h-6" /></div>}
              {isLessFair && <div className="p-2 bg-danger text-white rounded-xl"><AlertOctagon className="w-6 h-6" /></div>}
              {isNeutral && <div className="p-2 bg-gray-200 text-gray-600 rounded-xl"><MinusCircle className="w-6 h-6" /></div>}
              
              <div>
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Fairness Shift</div>
                <div className={`text-lg font-bold ${
                  isMoreFair ? 'text-safe' : isLessFair ? 'text-danger' : 'text-gray-600'
                }`}>
                  {isMoreFair ? 'More Fair for You' : isLessFair ? 'Less Fair for You' : 'Mostly Unchanged'}
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed mt-2">
              {isMoreFair ? 'The new version introduces terms that are generally more protective of your rights.' :
               isLessFair ? 'Warning: The new version shifts liability or removes protections you previously had.' :
               'The core legal obligations remain balanced similarly to the original version.'}
            </p>
          </div>

          <CompareExportButton comparisonId={comparison.id} />
        </div>
      </div>
    </div>
  );
}
