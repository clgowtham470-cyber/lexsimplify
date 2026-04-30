'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileUp, Search, ArrowRight, Loader2, FileText, X, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { documentsApi } from '@/lib/api';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface UploadZoneProps {
  label: string;
  sublabel: string;
  onFileSelect: (file: File | null) => void;
  onDocSelect: (id: string | null) => void;
  selectedFile: File | null;
  selectedDocId: string | null;
  existingDocs: any[];
}

function UploadZone({ label, sublabel, onFileSelect, onDocSelect, selectedFile, selectedDocId, existingDocs }: UploadZoneProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    onFileSelect(acceptedFiles[0]);
    onDocSelect(null);
  }, [onFileSelect, onDocSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'image/*': ['.png', '.jpg', '.jpeg'] },
    multiple: false
  });

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-navy mb-1">{label}</h3>
        <p className="text-xs text-gray-400 mb-3">{sublabel}</p>
      </div>

      <div 
        {...getRootProps()} 
        className={`relative border-2 border-dashed rounded-2xl p-8 transition-all cursor-pointer text-center group
          ${isDragActive ? 'border-saffron bg-saffron/5' : 'border-gray-200 hover:border-saffron/50 hover:bg-gray-50/50'}
          ${selectedFile ? 'border-saffron bg-saffron/5' : ''}
        `}
      >
        <input {...getInputProps()} />
        {selectedFile ? (
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center mb-3">
              <FileText className="w-6 h-6 text-saffron" />
            </div>
            <p className="text-xs font-bold text-navy truncate max-w-full">{selectedFile.name}</p>
            <button 
              onClick={(e) => { e.stopPropagation(); onFileSelect(null); }}
              className="mt-2 text-[10px] font-bold text-danger hover:underline"
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors ${isDragActive ? 'bg-saffron text-white' : 'bg-gray-50 text-gray-400 group-hover:bg-white group-hover:text-saffron'}`}>
              <FileUp className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-navy">Drop PDF or Image here</p>
            <p className="text-[10px] text-gray-400 mt-1">or click to browse</p>
          </div>
        )}
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-gray-100"></div>
        </div>
        <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-widest">
          <span className="bg-white px-2 text-gray-300">OR CHOOSE EXISTING</span>
        </div>
      </div>

      <select
        value={selectedDocId || ''}
        onChange={(e) => {
          onDocSelect(e.target.value || null);
          onFileSelect(null);
        }}
        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium text-navy outline-none focus:ring-2 focus:ring-saffron/30"
      >
        <option value="">Select a document...</option>
        {existingDocs.map(doc => (
          <option key={doc.id} value={doc.id}>{doc.original_filename}</option>
        ))}
      </select>
    </div>
  );
}

export default function CompareUpload() {
  const router = useRouter();
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [docAId, setDocAId] = useState<string | null>(null);
  const [docBId, setDocBId] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);
  const [progress, setProgress] = useState({ stage: '', progress: 0 });

  const { data: docsResponse } = useQuery({
    queryKey: ['documents'],
    queryFn: () => documentsApi.list(1, 100).then(res => res.data)
  });

  const docsData = docsResponse?.documents || [];

  const handleCompare = async () => {
    if ((!fileA && !docAId) || (!fileB && !docBId)) {
      return toast.error('Please select both versions to compare');
    }

    setComparing(true);
    const formData = new FormData();
    if (fileA) formData.append('fileA', fileA);
    if (fileB) formData.append('fileB', fileB);
    if (docAId) formData.append('documentAId', docAId);
    if (docBId) formData.append('documentBId', docBId);

    try {
      const token = localStorage.getItem('lexsimplify_token');
      const fetchRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/comparisons`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!fetchRes.ok) {
        const errorData = await fetchRes.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to start comparison');
      }

      const data = await fetchRes.json();
      const comparisonId = data.comparisonId;
      
      // Start SSE listener
      const eventSource = new EventSource(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/comparisons/${comparisonId}/progress`);
      
      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        setProgress(data);
        if (data.stage === 'Done') {
          eventSource.close();
          toast.success('Comparison complete!');
          router.push(`/compare/${comparisonId}`);
        }
        if (data.error) {
          eventSource.close();
          setComparing(false);
          toast.error(data.stage || 'Comparison failed');
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        setComparing(false);
        toast.error('Lost connection to server');
      };

    } catch (err: any) {
      setComparing(false);
      const msg = err.message || 'Failed to start comparison';
      toast.error(`Error: ${msg}`);
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-[32px] p-8 md:p-12 shadow-2xl shadow-navy/5 border border-gray-100">
        <div className="grid md:grid-cols-2 gap-12 mb-12 relative">
          {/* Vertical Divider */}
          <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-gray-100 -translate-x-1/2"></div>
          
          <UploadZone 
            label="Version A (Old)" 
            sublabel="The original or previous version"
            onFileSelect={setFileA}
            onDocSelect={setDocAId}
            selectedFile={fileA}
            selectedDocId={docAId}
            existingDocs={docsData || []}
          />

          <UploadZone 
            label="Version B (New)" 
            sublabel="The draft or updated version"
            onFileSelect={setFileB}
            onDocSelect={setDocBId}
            selectedFile={fileB}
            selectedDocId={docBId}
            existingDocs={docsData || []}
          />
        </div>

        {comparing ? (
          <div className="space-y-6 animate-pulse">
            <div className="flex items-center justify-between text-sm font-bold text-navy">
              <span>{progress.stage || 'Initializing AI Comparison...'}</span>
              <span>{progress.progress}%</span>
            </div>
            <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-saffron transition-all duration-500 ease-out"
                style={{ width: `${progress.progress}%` }}
              />
            </div>
            <p className="text-center text-xs text-gray-400">Our AI is semantically matching every clause. This takes about 20-30 seconds.</p>
          </div>
        ) : (
          <button
            onClick={handleCompare}
            className="w-full py-5 bg-saffron text-white text-lg font-bold rounded-2xl shadow-xl shadow-saffron/20 hover:shadow-2xl hover:-translate-y-1 transition-all flex items-center justify-center gap-3 group"
          >
            Compare Documents
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        )}
      </div>

      <div className="mt-12 p-6 bg-navy/5 rounded-2xl flex items-start gap-4">
        <div className="p-2 bg-white rounded-xl text-navy shadow-sm">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-navy">How it works</h4>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            LexSimplify analyzes both documents side-by-side. It doesn&apos;t just look for text changes—it understands the 
            legal meaning. If a clause was reworded but has the same effect, we&apos;ll mark it as &quot;Unchanged&quot;. If a new 
            restriction was added, we&apos;ll flag it.
          </p>
        </div>
      </div>
    </div>
  );
}
