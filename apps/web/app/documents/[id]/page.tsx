'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Scale, ArrowLeft, Download, FileText, AlertTriangle, Shield, ChevronDown, ChevronUp,
  MessageCircle, Send, X, CheckCircle, XCircle, Loader2, Sparkles, Eye, EyeOff, RefreshCw, RotateCcw, Volume2, Zap, Mic
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { documentsApi } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

function RiskBadge({ level }: { level: string }) {
  if (level === 'danger') return <span className="risk-danger"><AlertTriangle className="w-3 h-3" /> High Risk</span>;
  if (level === 'caution') return <span className="risk-caution"><Shield className="w-3 h-3" /> Caution</span>;
  return <span className="risk-safe"><CheckCircle className="w-3 h-3" /> Safe</span>;
}

export default function DocumentPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const docId = Number(params.id);
  const [expandedClauses, setExpandedClauses] = useState<Set<number>>(new Set());
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [isListening, setIsListening] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const clauseRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => { if (!authLoading && !user) router.push('/login'); }, [user, authLoading, router]);

  const { data: doc, isLoading } = useQuery({
    queryKey: ['document', docId],
    queryFn: () => documentsApi.get(docId).then(r => r.data),
    enabled: !!user && !!docId,
  });

  useEffect(() => {
    if (doc?.chatMessages) setChatMessages(doc.chatMessages.map((m: any) => ({ role: m.role, content: m.content })));
  }, [doc]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);

  const toggleClause = (id: number) => {
    setExpandedClauses(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const scrollToClause = (id: number) => {
    clauseRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleExport = async () => {
    try {
      const res = await documentsApi.export(docId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url;
      a.download = `LexSimplify-Report-${docId}.pdf`; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF downloaded!');
    } catch { toast.error('Export failed'); }
  };

  const handleChat = async () => {
    if (!chatInput.trim() || streaming) return;
    const msg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: msg }]);
    setStreaming(true);
    setChatMessages(prev => [...prev, { role: 'assistant', content: '' }]);

    try {
      const token = localStorage.getItem('lexsimplify_token');
      const response = await fetch(`${API_URL}/api/documents/${docId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: msg }),
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No reader');

      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep the last (potentially partial) line in the buffer

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const d = JSON.parse(line.slice(6));
            if (d.type === 'token') {
              setChatMessages(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                updated[updated.length - 1] = { ...last, content: last.content + d.content };
                return updated;
              });
            }
          } catch (e) {
            console.error('SSE Parse Error:', e);
          }
        }
      }
    } catch { toast.error('Chat failed'); } finally {
      setStreaming(false);
    }
  };

  const handleMic = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      toast('Listening...', { icon: '🎙️' });
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setChatInput(prev => prev ? `${prev} ${transcript}` : transcript);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
      toast.error('Speech recognition error');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleReanalyze = async () => {
    try {
      await documentsApi.reanalyze(docId);
      toast.success('Re-analysis started!');
      window.location.reload(); // Simple way to reset state and show processing
    } catch { toast.error('Re-analysis failed'); }
  };

  if (authLoading || !user || isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 text-saffron animate-spin" /></div>;
  }
  if (!doc) {
    return <div className="min-h-screen flex items-center justify-center"><p>Document not found</p></div>;
  }

  // If status is processing, show a progress screen instead of the partial analysis
  if (doc.status === 'processing') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md p-8 card">
          <div className="w-16 h-16 bg-saffron/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Loader2 className="w-8 h-8 text-saffron animate-spin" />
          </div>
          <h1 className="text-2xl font-heading font-bold text-navy mb-3">Analyzing Document...</h1>
          <p className="text-gray-500 mb-6">Our AI is reading your document and identifying risks. This usually takes 15-30 seconds.</p>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div 
              className="bg-saffron h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: '70%' }}
              transition={{ duration: 10, repeat: Infinity }}
            />
          </div>
        </div>
      </div>
    );
  }

  const clauses = doc.clauses || [];
  const dangerCount = clauses.filter((c: any) => c.risk_level === 'danger').length;
  const cautionCount = clauses.filter((c: any) => c.risk_level === 'caution').length;
  const safeCount = clauses.filter((c: any) => c.risk_level === 'safe').length;
  
  // Safety check for missing_clauses
  let missingClauses: string[] = [];
  try {
    if (Array.isArray(doc.missing_clauses)) {
      missingClauses = doc.missing_clauses;
    } else if (typeof doc.missing_clauses === 'string') {
      missingClauses = JSON.parse(doc.missing_clauses);
    }
  } catch (e) {
    missingClauses = [];
  }
  const highestRiskClause = clauses.find((c: any) => c.risk_level === 'danger');

  const suggestedChips = [
    'What are my main risks?',
    'Can I negotiate any clause?',
    "What's missing from this contract?",
    ...(highestRiskClause ? [`Explain clause: ${highestRiskClause.title}`] : []),
  ];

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
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="p-2 text-gray-400 hover:text-navy transition-colors"><ArrowLeft className="w-5 h-5" /></Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-saffron to-saffron-700 rounded-lg flex items-center justify-center">
                <Scale className="w-4 h-4 text-white" />
              </div>
              <span className="font-heading font-bold text-navy">{doc.original_filename}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href={`/compare?documentAId=${doc.id}`} className="hidden md:flex px-4 py-2 text-saffron bg-saffron/10 text-sm font-bold items-center gap-2 rounded-xl border border-saffron/20 hover:bg-saffron/20 transition-colors">
              <Scale className="w-4 h-4" /> Compare with another
            </Link>
            <button onClick={handleReanalyze} className="px-4 py-2 text-navy text-sm font-bold flex items-center gap-2 hover:bg-white/50 rounded-xl transition-colors">
              <RotateCcw className="w-4 h-4" /> Re-analyze
            </button>
            <button onClick={handleReanalyze} className="px-6 py-2 bg-gradient-to-r from-navy to-navy-700 text-white text-sm font-bold flex items-center gap-2 rounded-xl shadow-lg hover:shadow-navy/20 transition-all hover:scale-[1.02]">
              <Sparkles className="w-4 h-4 text-saffron" /> Analyze Document
            </button>
            <button onClick={handleExport} className="btn-primary text-sm flex items-center gap-2">
              <Download className="w-4 h-4" /> Export PDF
            </button>
          </div>
        </div>
      </nav>

      <div className="flex h-[calc(100vh-64px)] overflow-hidden">
        {/* Left Pane: Document Preview */}
        <div className="w-1/2 border-r border-gray-200 bg-gray-100 flex flex-col">
          <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Original Document</span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 bg-gray-200 rounded text-[10px] font-bold text-gray-600 uppercase">
                {doc.file_type}
              </span>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-8 flex justify-center">
            {doc.file_type === 'pdf' ? (
              <iframe
                src={`${API_URL}/${doc.file_path.replace(/\\/g, '/')}#toolbar=0`}
                className="w-full h-full rounded-lg shadow-2xl bg-white"
                title="Document Preview"
              />
            ) : (
              <div className="max-w-full">
                <img
                  src={`${API_URL}/${doc.file_path.replace(/\\/g, '/')}`}
                  alt="Document"
                  className="max-w-full h-auto rounded-lg shadow-2xl"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Analysis Content */}
        <div className="w-1/2 flex flex-col h-full bg-white/40 backdrop-blur-xl">
          {/* Risk Scorecard Header */}
          <div className="p-6 border-b border-white/20 bg-white/40">
            <h2 className="text-xl font-heading font-bold text-navy mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-saffron" /> Risk Analysis Scorecard
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-red-50 rounded-2xl p-4 border border-red-100 shadow-sm">
                <div className="text-2xl font-bold text-danger">{dangerCount}</div>
                <div className="text-[10px] font-bold text-danger/60 uppercase tracking-widest">High Risk</div>
              </div>
              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 shadow-sm">
                <div className="text-2xl font-bold text-caution">{cautionCount}</div>
                <div className="text-[10px] font-bold text-caution/60 uppercase tracking-widest">Cautions</div>
              </div>
              <div className="bg-green-50 rounded-2xl p-4 border border-green-100 shadow-sm">
                <div className="text-2xl font-bold text-safe">{safeCount}</div>
                <div className="text-[10px] font-bold text-safe/60 uppercase tracking-widest">Safe Clauses</div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-3xl mx-auto">
              {/* Quick Risk Jump Bar */}
              {dangerCount > 0 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-hide">
                  <span className="text-[10px] font-bold text-navy/40 uppercase tracking-widest whitespace-nowrap">Jump to Risks:</span>
                  {clauses.filter((c: any) => c.risk_level === 'danger').map((c: any) => (
                    <button key={c.id} onClick={() => scrollToClause(c.id)}
                      className="px-3 py-1.5 bg-danger/10 border border-danger/20 rounded-lg text-danger text-[10px] font-bold whitespace-nowrap hover:bg-danger hover:text-white transition-all">
                      Clause {c.clause_index}
                    </button>
                  ))}
                </div>
              )}
          {/* Summary Panel */}
          {doc.summary && (
            <motion.div className="card p-8 mb-6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-saffron" />
                <h2 className="text-xl font-heading font-bold text-navy">Document Summary</h2>
              </div>
              <p className="text-gray-700 leading-relaxed mb-6">{doc.summary}</p>

              {missingClauses.length > 0 && (
                <div className="border-t border-gray-100 pt-5 mt-5">
                  <h3 className="text-sm font-bold text-danger mb-3 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" /> Missing Protective Clauses
                  </h3>
                  <div className="space-y-2">
                    {missingClauses.map((mc: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-gray-600">
                        <XCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                        {mc}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 mt-6 pt-5 border-t border-gray-100 text-sm">
                <span className="flex items-center gap-1.5 text-gray-500"><FileText className="w-4 h-4" /> {clauses.length} clauses</span>
                <span className="flex items-center gap-1.5 text-danger"><AlertTriangle className="w-4 h-4" /> {dangerCount} red flags</span>
                <span className="flex items-center gap-1.5 text-caution"><Shield className="w-4 h-4" /> {cautionCount} cautions</span>
              </div>
            </motion.div>
          )}

              {/* Clauses */}
              <div className="space-y-4">
                {clauses.map((clause: any, i: number) => (
                  <motion.div
                    key={clause.id}
                    ref={(el: any) => (clauseRefs.current[clause.id] = el)}
                    className="card p-6 relative group overflow-hidden border-none shadow-md bg-white/60 hover:bg-white transition-all"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm
                          ${clause.risk_level === 'danger' ? 'bg-danger text-white' : 
                            clause.risk_level === 'caution' ? 'bg-caution text-white' : 'bg-safe text-white'}`}>
                          {clause.clause_index}
                        </div>
                        <h3 className="font-heading font-bold text-navy">{clause.title}</h3>
                      </div>
                      <span className={`risk-badge 
                        ${clause.risk_level === 'danger' ? 'risk-danger' : 
                          clause.risk_level === 'caution' ? 'risk-caution' : 'risk-safe'}`}>
                        {clause.risk_level === 'danger' ? 'High Risk' : 
                         clause.risk_level === 'caution' ? 'Caution' : 'Safe'}
                      </span>
                    </div>

                  <p className="text-navy/70 text-sm mb-4 leading-relaxed bg-gray-50/50 p-4 rounded-xl border border-gray-100 relative group/voice">
                    {clause.simplified_text}
                    <button 
                      onClick={() => {
                        const synth = window.speechSynthesis;
                        if (synth.speaking) {
                          synth.cancel();
                          return;
                        }
                        const utter = new SpeechSynthesisUtterance(clause.simplified_text);
                        // Basic language detection
                        if (/[\u0900-\u097F]/.test(clause.simplified_text)) utter.lang = 'hi-IN';
                        else if (/[\u0C80-\u0CFF]/.test(clause.simplified_text)) utter.lang = 'kn-IN';
                        utter.rate = 0.9;
                        synth.speak(utter);
                      }}
                      className="absolute bottom-2 right-2 p-1.5 bg-white shadow-sm rounded-lg text-gray-400 hover:text-saffron opacity-0 group-hover/voice:opacity-100 transition-all"
                      title="Read Aloud"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </p>

                    {clause.explanation && clause.risk_level !== 'safe' && (
                      <div className="space-y-3 mt-4 pt-4 border-t border-gray-100">
                        <div className="flex gap-2">
                          <div className="text-[10px] font-bold text-danger uppercase tracking-widest mt-1">The Risk:</div>
                          <p className="text-xs text-gray-500 italic">{clause.explanation.split('The "Ask":')[0].replace('The Risk:', '').trim()}</p>
                        </div>
                        {clause.explanation.includes('The "Ask":') && (
                          <div className="bg-saffron/5 p-3 rounded-lg border border-saffron/10">
                            <div className="text-[10px] font-bold text-saffron uppercase tracking-widest mb-1 flex items-center gap-1">
                              <Zap className="w-3 h-3" /> The &quot;Ask&quot; (Negotiation Tip):
                            </div>
                            <p className="text-sm text-navy/80 font-medium">{clause.explanation.split('The "Ask":')[1].trim()}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between">
                      <button
                        onClick={() => toggleClause(clause.id)}
                        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-navy transition-colors"
                      >
                        {expandedClauses.has(clause.id) ? <><EyeOff className="w-3 h-3" /> Hide original</> : <><Eye className="w-3 h-3" /> Show original text</>}
                      </button>
                    </div>

                    <AnimatePresence>
                      {expandedClauses.has(clause.id) && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 p-4 bg-gray-50 rounded-xl text-xs text-gray-600 leading-relaxed font-mono">
                            {clause.original_text}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chat FAB */}
      <button
        onClick={() => setChatOpen(!chatOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-saffron to-saffron-700 rounded-2xl shadow-xl shadow-saffron/30 flex items-center justify-center text-white hover:scale-105 transition-transform z-50"
      >
        {chatOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>

      {/* Chat Panel */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col z-50 overflow-hidden"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-navy to-navy-700 text-white flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-saffron" />
              <div>
                <h3 className="font-semibold text-sm">Legal Assistant</h3>
                <p className="text-navy-200 text-xs">Ask about your document</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.length === 0 && (
                <div className="text-center py-8">
                  <MessageCircle className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm mb-4">Ask me anything about this document</p>
                  <div className="space-y-2">
                    {suggestedChips.map((chip) => (
                      <button key={chip} onClick={() => { setChatInput(chip); }}
                        className="block w-full text-left text-xs px-3 py-2 bg-gray-50 rounded-lg text-gray-600 hover:bg-saffron-50 hover:text-saffron transition-colors">
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed
                    ${msg.role === 'user' ? 'bg-saffron text-white rounded-br-md' : 'bg-gray-100 text-gray-700 rounded-bl-md'}`}>
                    {msg.content || (streaming && i === chatMessages.length - 1 ? (
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" /><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.1s'}} /><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay:'0.2s'}} /></span>
                    ) : '')}
                  </div>
                  {msg.role === 'assistant' && msg.content && (
                    <button 
                      onClick={() => {
                        const synth = window.speechSynthesis;
                        if (synth.speaking) {
                          synth.cancel();
                        } else {
                          const utter = new SpeechSynthesisUtterance(msg.content);
                          // Detect language
                          if (/[\u0900-\u097F]/.test(msg.content)) utter.lang = 'hi-IN';
                          else if (/[\u0C80-\u0CFF]/.test(msg.content)) utter.lang = 'kn-IN';
                          utter.rate = 0.95;
                          synth.speak(utter);
                        }
                      }}
                      className="mt-1 flex items-center gap-1 text-[10px] font-bold text-gray-400 hover:text-saffron transition-colors px-1"
                    >
                      <Volume2 className="w-3 h-3" /> Read Aloud
                    </button>
                  )}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                  placeholder="Ask about a clause..."
                  className="flex-1 px-4 py-2.5 bg-gray-50 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-saffron/30 transition-all"
                />
                <button 
                  onClick={handleMic}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                    isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 text-gray-400 hover:text-navy'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button onClick={handleChat} disabled={streaming || !chatInput.trim()}
                  className="w-10 h-10 bg-saffron rounded-xl flex items-center justify-center text-white hover:bg-saffron-600 transition-colors disabled:opacity-50">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
