'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import {
  Scale, Upload, FileText, AlertTriangle, Shield, ChevronRight,
  Trash2, LogOut, Plus, Clock, CheckCircle, XCircle, Loader2, ArrowRight
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { documentsApi } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const stageLabels: Record<string, string> = {
  extracted: 'Reading document...',
  clauses_identifying: 'Identifying clauses...',
  clauses_identified: 'Clauses found!',
  simplifying: 'Simplifying language...',
  summarizing: 'Generating summary...',
  done: 'Done!',
  error: 'Error occurred',
};

export default function DashboardPage() {
  const { user, logout, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ stage: string; progress: number } | null>(null);
  const [processingDocId, setProcessingDocId] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const { data, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: () => documentsApi.list(1, 50).then(r => r.data),
    enabled: !!user,
    refetchInterval: processingDocId ? 3000 : false,
  });

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error('File too large (max 20MB)'); return; }

    setUploading(true);
    setUploadProgress({ stage: 'uploading', progress: 5 });
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await documentsApi.upload(formData);
      const docId = data.id;
      setProcessingDocId(docId);

      // Connect SSE for progress
      const token = localStorage.getItem('lexsimplify_token');
      const es = new EventSource(`${API_URL}/api/documents/${docId}/progress?token=${token}`);
      es.onmessage = (event) => {
        const d = JSON.parse(event.data);
        setUploadProgress({ stage: d.stage, progress: d.progress });
        if (d.stage === 'done') {
          es.close();
          setUploading(false);
          setUploadProgress(null);
          setProcessingDocId(null);
          queryClient.invalidateQueries({ queryKey: ['documents'] });
          toast.success('Document analyzed!');
          router.push(`/documents/${docId}`);
        }
        if (d.stage === 'error') {
          es.close();
          setUploading(false);
          setUploadProgress(null);
          setProcessingDocId(null);
          toast.error('Processing failed');
          queryClient.invalidateQueries({ queryKey: ['documents'] });
        }
      };
      es.onerror = () => { es.close(); setUploading(false); setUploadProgress(null); };
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed');
      setUploading(false);
      setUploadProgress(null);
    }
  }, [queryClient, router]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'image/*': ['.jpg', '.jpeg', '.png', '.webp'] },
    maxFiles: 1,
    disabled: uploading,
  });

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this document?')) return;
    try {
      await documentsApi.delete(id);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const [searchQuery, setSearchQuery] = useState('');

  const documents = (data?.documents || []).filter((d: any) => 
    d.original_filename.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const allDocs = data?.documents || [];
  const totalRedFlags = allDocs.reduce((sum: number, d: any) => sum + (d.red_flag_count || 0), 0);

  if (authLoading || !user) return null;

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Premium Glowing Background */}
      <div className="glowing-bg">
        <div className="blob blob-saffron animate-mesh" />
        <div className="blob blob-navy animate-mesh" style={{ animationDelay: '-5s' }} />
        <div className="blob blob-amber animate-mesh" style={{ animationDelay: '-10s' }} />
      </div>

      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/40 backdrop-blur-2xl border-b border-white/20">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-saffron to-saffron-700 rounded-xl flex items-center justify-center shadow-lg shadow-saffron/20">
              <Scale className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-heading font-bold text-navy">LexSimplify</span>
          </Link>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-full">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">System Active</span>
            </div>
            <div className="h-8 w-px bg-gray-200" />
            <span className="text-sm font-medium text-navy">Hi, {user.name}</span>
            <button onClick={() => { logout(); router.push('/'); }} className="p-2 text-gray-400 hover:text-danger transition-colors bg-gray-50 rounded-lg" title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Header Section */}
        <div className="mb-10">
          <h1 className="text-3xl font-heading font-bold text-navy mb-2">Welcome back, {user.name.split(' ')[0]}!</h1>
          <p className="text-gray-500">You have {allDocs.length} documents stored in your vault.</p>
        </div>

        {/* Compare Banner */}
        <div className="mb-10 bg-gradient-to-r from-navy to-navy-800 rounded-2xl p-6 text-white shadow-xl shadow-navy/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
              <Scale className="w-6 h-6 text-saffron" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Have two versions of a contract?</h3>
              <p className="text-white/70 text-sm">Compare them side-by-side to instantly spot additions, deletions, and hidden risks.</p>
            </div>
          </div>
          <Link href="/compare" className="whitespace-nowrap px-6 py-3 bg-saffron text-white font-bold rounded-xl shadow-lg shadow-saffron/20 hover:scale-105 transition-transform flex items-center gap-2">
            Compare Documents <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card p-6 flex items-center gap-5 border-none shadow-sm hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-navy-50 rounded-2xl flex items-center justify-center shadow-inner">
              <FileText className="w-7 h-7 text-navy" />
            </div>
            <div>
              <div className="text-2xl font-bold text-navy">{allDocs.length}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Vault</div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card p-6 flex items-center gap-5 border-none shadow-sm hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center shadow-inner">
              <AlertTriangle className="w-7 h-7 text-danger" />
            </div>
            <div>
              <div className="text-2xl font-bold text-danger">{totalRedFlags}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Critical Risks</div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card p-6 flex items-center gap-5 border-none shadow-sm hover:shadow-md transition-shadow">
            <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center shadow-inner">
              <Shield className="w-7 h-7 text-safe" />
            </div>
            <div>
              <div className="text-2xl font-bold text-safe">{allDocs.filter((d: any) => d.red_flag_count === 0 && d.status === 'done').length}</div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Clean Records</div>
            </div>
          </motion.div>
        </div>

        {/* Upload Zone */}
        <div
          {...getRootProps()}
          className={`card p-8 mb-8 border-2 border-dashed cursor-pointer text-center transition-all duration-300
            ${isDragActive ? 'border-saffron bg-saffron-50' : 'border-gray-200 hover:border-saffron/50'}
            ${uploading ? 'pointer-events-none opacity-70' : ''}`}
        >
          <input {...getInputProps()} />
          {uploading && uploadProgress ? (
            <div>
              <Loader2 className="w-10 h-10 text-saffron mx-auto mb-4 animate-spin" />
              <p className="text-navy font-semibold mb-2">{stageLabels[uploadProgress.stage] || 'Processing...'}</p>
              <div className="w-full max-w-md mx-auto h-3 bg-gray-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-saffron to-saffron-600 rounded-full progress-striped"
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress.progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <p className="text-sm text-gray-400 mt-2">{uploadProgress.progress}%</p>
            </div>
          ) : (
            <div>
              <div className="w-16 h-16 bg-saffron-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-saffron" />
              </div>
              <p className="text-navy font-semibold text-lg mb-1">Drop your document here</p>
              <p className="text-gray-400 text-sm">PDF or image files, up to 20MB</p>
            </div>
          )}
        </div>

        {/* Document List Header & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-heading font-bold text-navy">Your Documents</h2>
          <div className="relative group">
            <input 
              type="text" 
              placeholder="Search documents..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-saffron/20 w-full md:w-64 transition-all"
            />
            <Plus className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-saffron transition-colors" />
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-20"><Loader2 className="w-8 h-8 text-saffron mx-auto animate-spin" /></div>
        ) : allDocs.length === 0 ? (
          <div className="text-center py-20 card border-none shadow-sm">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-10 h-10 text-gray-300" />
            </div>
            <p className="text-navy font-bold text-lg mb-2">No documents yet</p>
            <p className="text-gray-400 text-sm max-w-xs mx-auto">Upload your first legal document to see the magic of LexSimplify.</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400">No documents match your search &quot;{searchQuery}&quot;</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {documents.map((doc: any, i: number) => {
                const clauses = doc.clauses || [];
                const danger = clauses.filter((c: any) => c.risk_level === 'danger').length;
                const caution = clauses.filter((c: any) => c.risk_level === 'caution').length;
                const safe = clauses.filter((c: any) => c.risk_level === 'safe').length;
                const total = clauses.length || 1;

                return (
                  <motion.div
                    key={doc.id}
                    className="card p-6 group"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-navy-50 rounded-xl flex items-center justify-center">
                          <FileText className="w-5 h-5 text-navy" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-navy text-sm truncate max-w-[180px]">{doc.original_filename}</h3>
                          <p className="text-xs text-gray-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(doc.created_at).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                      </div>
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                        className="p-1.5 text-gray-300 hover:text-danger transition-colors opacity-0 group-hover:opacity-100">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Status */}
                    <div className="mb-4">
                      {doc.status === 'done' && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-safe bg-safe-light px-2.5 py-1 rounded-full">
                          <CheckCircle className="w-3 h-3" /> Analyzed
                        </span>
                      )}
                      {doc.status === 'processing' && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-saffron bg-saffron-50 px-2.5 py-1 rounded-full">
                          <Loader2 className="w-3 h-3 animate-spin" /> Processing
                        </span>
                      )}
                      {doc.status === 'error' && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-danger bg-danger-light px-2.5 py-1 rounded-full">
                          <XCircle className="w-3 h-3" /> Error
                        </span>
                      )}
                    </div>

                    {/* Risk bar */}
                    {doc.status === 'done' && clauses.length > 0 && (
                      <div className="mb-4">
                        <div className="flex h-2 rounded-full overflow-hidden bg-gray-100">
                          {danger > 0 && <div className="bg-danger" style={{ width: `${(danger / total) * 100}%` }} />}
                          {caution > 0 && <div className="bg-caution" style={{ width: `${(caution / total) * 100}%` }} />}
                          {safe > 0 && <div className="bg-safe" style={{ width: `${(safe / total) * 100}%` }} />}
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                          {danger > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-danger" />{danger} risk</span>}
                          {caution > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-caution" />{caution} caution</span>}
                          {safe > 0 && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-safe" />{safe} safe</span>}
                        </div>
                      </div>
                    )}

                    {doc.red_flag_count > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-danger font-medium mb-4">
                        <AlertTriangle className="w-3.5 h-3.5" /> {doc.red_flag_count} red flag{doc.red_flag_count > 1 ? 's' : ''}
                      </div>
                    )}

                    <Link href={`/documents/${doc.id}`}
                      className="flex items-center justify-center gap-1 w-full py-2.5 text-sm font-semibold text-navy bg-navy-50 rounded-xl hover:bg-navy-100 transition-colors">
                      View Analysis <ChevronRight className="w-4 h-4" />
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
