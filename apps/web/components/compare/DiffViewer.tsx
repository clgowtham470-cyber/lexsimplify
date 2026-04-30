'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, AlertTriangle, Shield, ShieldAlert, ArrowRight, Check, X, Plus, Minus } from 'lucide-react';

interface DiffViewerProps {
  comparison: any;
}

export default function DiffViewer({ comparison }: DiffViewerProps) {
  const [filter, setFilter] = useState('All');
  const [expandedClauses, setExpandedClauses] = useState<Set<number>>(new Set());

  let diffData = [];
  try {
    if (typeof comparison.diff_data === 'string') {
      diffData = JSON.parse(comparison.diff_data);
    } else if (comparison.diff_data) {
      diffData = comparison.diff_data;
    }
  } catch (e) {
    console.error('Failed to parse diff_data', e);
  }

  if (diffData && !Array.isArray(diffData) && Array.isArray((diffData as any).diff)) {
    diffData = (diffData as any).diff;
  }
  
  if (!Array.isArray(diffData)) {
    diffData = [];
  }

  
  const filteredData = diffData.filter((item: any) => {
    if (filter === 'All') return true;
    return item.status.toLowerCase() === filter.toLowerCase();
  });

  const toggleClause = (index: number) => {
    const newExpanded = new Set(expandedClauses);
    if (newExpanded.has(index)) newExpanded.delete(index);
    else newExpanded.add(index);
    setExpandedClauses(newExpanded);
  };

  const getRiskIcon = (risk: string) => {
    if (risk === 'danger') return <ShieldAlert className="w-4 h-4 text-danger" />;
    if (risk === 'caution') return <AlertTriangle className="w-4 h-4 text-amber-500" />;
    return <Shield className="w-4 h-4 text-safe" />;
  };

  const getRiskColor = (risk: string) => {
    if (risk === 'danger') return 'text-danger bg-danger/10';
    if (risk === 'caution') return 'text-amber-600 bg-amber-50';
    return 'text-safe bg-safe/10';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 mb-6">
        {['All', 'Added', 'Removed', 'Changed', 'Unchanged'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              filter === f ? 'bg-navy text-white' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredData.map((item: any, idx: number) => {
          const isExpanded = expandedClauses.has(idx) || item.status !== 'unchanged';
          const isAdded = item.status === 'added';
          const isRemoved = item.status === 'removed';
          const isChanged = item.status === 'changed';
          const isUnchanged = item.status === 'unchanged';

          const borderColor = isAdded ? 'border-l-safe' : isRemoved ? 'border-l-danger' : isChanged ? 'border-l-amber-500' : 'border-l-gray-300';
          const badgeColor = isAdded ? 'bg-safe/10 text-safe' : isRemoved ? 'bg-danger/10 text-danger' : isChanged ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500';

          return (
            <div key={idx} className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden border-l-[6px] ${borderColor}`}>
              <div 
                className="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => toggleClause(idx)}
              >
                <div className="flex items-center gap-4">
                  <div className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${badgeColor} flex items-center gap-1`}>
                    {isAdded && <Plus className="w-3 h-3" />}
                    {isRemoved && <Minus className="w-3 h-3" />}
                    {isChanged && <AlertTriangle className="w-3 h-3" />}
                    {isUnchanged && <Check className="w-3 h-3" />}
                    {item.status}
                  </div>
                  <h3 className={`font-bold text-navy ${isRemoved ? 'line-through opacity-60' : ''}`}>
                    {item.clauseTitle}
                  </h3>
                </div>
                {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-5 pt-0 border-t border-gray-50 mt-2">
                      
                      {isChanged && (
                        <div className="grid md:grid-cols-2 gap-6 mb-6">
                          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center justify-between">
                              {comparison.label_a}
                              <span className={`px-2 py-0.5 rounded-full ${getRiskColor(item.riskA)} flex items-center gap-1`}>
                                {getRiskIcon(item.riskA)} {item.riskA}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 line-through opacity-70">{item.simplifiedA}</p>
                          </div>
                          
                          <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                            <div className="text-[10px] font-bold text-navy uppercase tracking-widest mb-2 flex items-center justify-between">
                              {comparison.label_b}
                              <span className={`px-2 py-0.5 rounded-full ${getRiskColor(item.riskB)} flex items-center gap-1`}>
                                {getRiskIcon(item.riskB)} {item.riskB}
                              </span>
                            </div>
                            <p className="text-sm text-navy">{item.simplifiedB}</p>
                          </div>
                        </div>
                      )}

                      {isAdded && (
                        <div className="p-4 bg-safe/5 rounded-xl border border-safe/20 mb-6">
                          <div className="text-[10px] font-bold text-safe uppercase tracking-widest mb-2 flex items-center justify-between">
                            New in {comparison.label_b}
                            <span className={`px-2 py-0.5 rounded-full ${getRiskColor(item.riskB)} flex items-center gap-1`}>
                              {getRiskIcon(item.riskB)} {item.riskB}
                            </span>
                          </div>
                          <p className="text-sm text-navy">{item.simplifiedB || item.textB}</p>
                        </div>
                      )}

                      {isRemoved && (
                        <div className="p-4 bg-danger/5 rounded-xl border border-danger/20 mb-6 opacity-80">
                          <div className="text-[10px] font-bold text-danger uppercase tracking-widest mb-2 flex items-center justify-between">
                            Removed from {comparison.label_a}
                            <span className={`px-2 py-0.5 rounded-full ${getRiskColor(item.riskA)} flex items-center gap-1`}>
                              {getRiskIcon(item.riskA)} {item.riskA}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 line-through">{item.simplifiedA || item.textA}</p>
                        </div>
                      )}

                      {isUnchanged && (
                        <div className="p-4 bg-gray-50 rounded-xl mb-6">
                          <p className="text-sm text-gray-600">{item.simplifiedA || item.textA}</p>
                        </div>
                      )}

                      {item.changeExplanation && item.status !== 'unchanged' && (
                        <div className="flex gap-3 p-4 bg-amber-50/50 border border-amber-100 rounded-xl">
                          <div className="mt-0.5"><AlertTriangle className="w-4 h-4 text-amber-500" /></div>
                          <div>
                            <div className="text-xs font-bold text-amber-800 mb-1">What this means for you</div>
                            <p className="text-sm text-amber-900/80 leading-relaxed">{item.changeExplanation}</p>
                          </div>
                        </div>
                      )}

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {filteredData.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
            <p className="text-gray-400 font-medium">No clauses found matching &quot;{filter}&quot;.</p>
          </div>
        )}
      </div>
    </div>
  );
}
