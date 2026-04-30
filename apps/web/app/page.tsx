'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import {
  Shield, FileText, MessageCircle, Download,
  AlertTriangle, CheckCircle, Zap, ArrowRight,
  Scale, Eye, BookOpen, Clock, Users, FileSearch
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';

// --- CountUp Component ---
const CountUp = ({ value, suffix = "", isInView }: { value: number | string, suffix?: string, isInView: boolean }) => {
  const [count, setCount] = useState(0);
  const target = typeof value === 'string' ? parseFloat(value) : value;

  useEffect(() => {
    if (isInView) {
      let start = 0;
      const duration = 2000;
      const increment = target / (duration / 16);
      const timer = setInterval(() => {
        start += increment;
        if (start >= target) {
          setCount(target);
          clearInterval(timer);
        } else {
          setCount(start);
        }
      }, 16);
      return () => clearInterval(timer);
    }
  }, [isInView, target]);

  return <span>{typeof value === 'string' ? count.toFixed(1) : Math.floor(count).toLocaleString()}{suffix}</span>;
};

// --- Stats Bar Component ---
function StatsBar() {
  const [stats, setStats] = useState({ totalDocuments: 10000, avgRedFlags: 3.2, usersHelped: 5000 });
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    api.get('/api/stats').then(res => setStats(res.data)).catch(() => {});
  }, []);

  return (
    <div ref={ref} className="max-w-7xl mx-auto px-6 -mt-16 relative z-20">
      <div className="grid md:grid-cols-3 gap-6">
        {[
          { label: 'Documents Analysed', value: stats.totalDocuments, suffix: "+", icon: FileSearch, color: 'text-blue-500' },
          { label: 'Red Flags Per Doc', value: stats.avgRedFlags, suffix: " avg", icon: AlertTriangle, color: 'text-danger' },
          { label: 'Happy Users', value: stats.usersHelped, suffix: "+", icon: Users, color: 'text-safe' },
        ].map((item, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: i * 0.2 }}
            className="bg-white p-8 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 flex items-center gap-6 group hover:shadow-2xl transition-all"
          >
            <div className={`w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center ${item.color} group-hover:scale-110 transition-transform`}>
              <item.icon className="w-7 h-7" />
            </div>
            <div>
              <div className="text-3xl font-heading font-bold text-navy">
                <CountUp value={item.value} suffix={item.suffix} isInView={isInView} />
              </div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">{item.label}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// --- Floating Shapes ---
function FloatingBackground() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          className="absolute bg-white/5 border border-white/10 rounded-xl"
          style={{
            width: `${100 + i * 20}px`,
            height: `${140 + i * 20}px`,
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            transform: `rotate(${Math.random() * 360}deg)`,
            animation: `float ${10 + i * 2}s ease-in-out infinite alternate`,
          }}
        >
          <div className="w-1/2 h-1 bg-white/20 mt-4 ml-4 rounded-full" />
          <div className="w-3/4 h-1 bg-white/20 mt-2 ml-4 rounded-full" />
          <div className="w-1/3 h-1 bg-white/20 mt-2 ml-4 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen relative bg-gray-50/50 overflow-hidden">
      <Navbar />
      
      {/* Premium Glowing Background Blobs */}
      <div className="glowing-bg">
        <div className="blob blob-saffron animate-mesh" />
        <div className="blob blob-navy animate-mesh" style={{ animationDelay: '-5s' }} />
        <div className="blob blob-amber animate-mesh" style={{ animationDelay: '-10s' }} />
      </div>

      {/* Hero Section */}
      <section className="relative pt-44 pb-32 bg-navy overflow-hidden">
        <FloatingBackground />
        
        {/* Glow effects */}
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-saffron/10 to-transparent" />
        <div className="absolute bottom-0 left-0 w-1/3 h-1/2 bg-blue-500/10 blur-[120px] rounded-full" />

        <div className="relative max-w-7xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-md rounded-full text-saffron text-sm font-bold border border-white/10 mb-8">
            <Zap className="w-4 h-4" />
            Powered by Clause-Aware AI
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-heading font-bold text-white leading-tight mb-8">
            Know What You&apos;re <br />
            <span className="text-saffron relative inline-block">
              Signing
              <div className="absolute bottom-2 left-0 h-2 bg-saffron/30 -z-10 rounded-full w-full" />
            </span>
          </h1>

          <p className="text-lg md:text-xl text-white/60 mb-12 max-w-3xl mx-auto leading-relaxed">
            Upload any legal document. Get plain language explanations, red flag warnings, 
            and answers to your questions — in seconds. Built specifically for Indian legal contexts.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href={user ? "/dashboard" : "/register"} className="group btn-primary text-lg px-10 py-5 relative overflow-hidden">
              <span className="relative z-10">Upload a Document</span>
              <ArrowRight className="w-5 h-5 inline ml-2 group-hover:translate-x-1 transition-transform relative z-10" />
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </Link>
            <a href="#how-it-works" className="px-10 py-5 border-2 border-white/20 text-white font-bold rounded-2xl hover:bg-white/5 transition-all text-lg hover:border-white">
              See How It Works
            </a>
          </div>
        </div>
      </section>

      <StatsBar />

      {/* Features Grid */}
      <section id="features" className="py-32">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-navy mb-4">Deep Legal Intelligence</h2>
            <p className="text-gray-500 text-lg">LexSimplify breaks down the wall between you and complex legalese.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: FileSearch, title: 'Clause Breakdown', desc: 'We split your document into every single clause and explain each one simply, so you know exactly what each paragraph means.' },
              { icon: AlertTriangle, title: 'Red Flag Detection', desc: 'Unfair, unusual, or hidden risky clauses are highlighted in red with clear, plain-language warnings.', color: 'bg-red-50 text-red-600' },
              { icon: MessageCircle, title: 'Ask Anything', desc: 'Chat with your document using our AI. Ask questions about specific terms and get answers in plain English or Hindi.', color: 'bg-green-50 text-green-600' }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ 
                  y: -15, 
                  scale: 1.02,
                  boxShadow: "0 25px 50px -12px rgba(26, 39, 68, 0.15)"
                }}
                className="bg-white p-10 rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 group transition-all duration-300"
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-8 transition-transform duration-500 group-hover:rotate-[360deg] ${feature.color || 'bg-blue-50 text-blue-600'}`}>
                  <feature.icon className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-heading font-bold text-navy mb-4 group-hover:text-saffron transition-colors">{feature.title}</h3>
                <p className="text-gray-500 leading-relaxed group-hover:text-gray-600 transition-colors">{feature.desc}</p>
                <div className="mt-8 flex items-center gap-2 text-saffron font-bold text-sm opacity-0 group-hover:opacity-100 transition-all translate-x-[-10px] group-hover:translate-x-0">
                  Learn More <ArrowRight className="w-4 h-4" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-32 bg-navy text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-b from-gray-50/50 to-transparent" />
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-heading font-bold mb-4">Three Simple Steps</h2>
            <p className="text-white/50 text-lg">From confusion to clarity in less than 30 seconds.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {[
              { step: '01', title: 'Upload', desc: 'Drop your PDF or take a clear photo of any legal document.', icon: Download },
              { step: '02', title: 'AI Analysis', desc: 'Our legal AI reads every clause, simplifies language, and flags risks.', icon: Zap },
              { step: '03', title: 'Understand', desc: 'Read the summary, check flags, or chat to clear your doubts.', icon: CheckCircle }
            ].map((item, i) => (
              <div key={i} className="relative group">
                <div className="w-20 h-20 bg-saffron rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-saffron/20 group-hover:rotate-12 transition-transform">
                  <item.icon className="w-10 h-10 text-navy" />
                </div>
                <div className="text-saffron font-bold text-sm tracking-widest mb-2">STEP {item.step}</div>
                <h3 className="text-3xl font-heading font-bold mb-4">{item.title}</h3>
                <p className="text-white/60 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="bg-gradient-to-r from-saffron to-amber-500 p-12 rounded-[48px] text-navy shadow-2xl shadow-saffron/20">
            <h2 className="text-4xl md:text-5xl font-heading font-bold mb-6">Built for India</h2>
            <p className="text-lg font-medium max-w-2xl mx-auto mb-10 opacity-80">
              Specifically optimized for Indian rental agreements, employment contracts, 
              loan papers, and property documents. 
            </p>
            <div className="flex flex-wrap justify-center gap-6">
              {['Supports English & Hindi', 'Indian Law Aware', '100% Privacy Focused'].map((tag, i) => (
                <div key={i} className="px-6 py-3 bg-navy text-white rounded-full text-sm font-bold shadow-lg">
                  {tag}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-900 pt-20 pb-10 text-white/50 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-12 mb-20">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-6 text-white">
                <Scale className="w-6 h-6 text-saffron" />
                <span className="text-xl font-heading font-bold">LexSimplify</span>
              </div>
              <p className="max-w-sm mb-8 leading-relaxed">
                Empowering every citizen with the power to understand their legal obligations without needing a law degree.
              </p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-6">Company</h4>
              <ul className="space-y-4 text-sm">
                <li><Link href="#" className="hover:text-saffron transition-colors">About Us</Link></li>
                <li><Link href="#" className="hover:text-saffron transition-colors">How it Works</Link></li>
                <li><Link href="#" className="hover:text-saffron transition-colors">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-6">Legal</h4>
              <ul className="space-y-4 text-sm">
                <li><Link href="#" className="hover:text-saffron transition-colors">Privacy Policy</Link></li>
                <li><Link href="#" className="hover:text-saffron transition-colors">Terms of Use</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-xs italic text-center md:text-left">
              All analysis is for informational purposes only. LexSimplify is not a law firm and does not provide legal advice.
            </p>
            <p className="text-xs font-bold">
              © {new Date().getFullYear()} LexSimplify. Built with ❤️ in India.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
