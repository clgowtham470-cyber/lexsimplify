'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Scale, Settings, User, ArrowRight, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useSettings } from '@/contexts/SettingsContext';

export default function Navbar() {
  const { user } = useAuth();
  const { openSettings } = useSettings();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
      scrolled 
        ? 'bg-white/70 backdrop-blur-xl border-b border-gray-100 py-3 shadow-sm' 
        : 'bg-transparent py-5'
    }`}>
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 bg-gradient-to-br from-navy to-navy-700 rounded-xl flex items-center justify-center shadow-lg shadow-navy/20 group-hover:scale-110 transition-transform">
            <Scale className="w-6 h-6 text-saffron" />
          </div>
          <div>
            <span className={`text-xl font-heading font-bold block leading-none transition-colors ${scrolled ? 'text-navy' : 'text-white'}`}>LexSimplify</span>
            <span className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${scrolled ? 'text-gray-400' : 'text-white/60'}`}>Understand before you sign</span>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link 
                href="/dashboard" 
                className="hidden md:flex items-center gap-2 px-5 py-2.5 bg-saffron text-white font-bold rounded-xl shadow-lg shadow-saffron/20 hover:shadow-xl hover:-translate-y-0.5 transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
              </Link>
              
              <Link 
                href="/compare" 
                className="hidden md:flex items-center gap-2 px-4 py-2.5 bg-gray-50 text-navy font-bold rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors"
              >
                <Scale className="w-4 h-4" />
                Compare Docs
              </Link>

              <button
                onClick={() => openSettings('account')}
                className="p-2.5 border-2 border-navy/10 text-navy hover:border-navy rounded-xl transition-all flex items-center gap-2"
                title="Settings"
              >
                <Settings className="w-5 h-5" />
                <span className="hidden lg:inline text-sm font-bold">Settings</span>
              </button>

              <button
                onClick={() => openSettings('account')}
                className="w-10 h-10 bg-gradient-to-br from-saffron to-saffron-600 rounded-xl flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-saffron/20 border-2 border-white hover:scale-110 transition-transform"
              >
                {getInitials(user.name)}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className={`px-5 py-2.5 text-sm font-bold transition-colors ${scrolled ? 'text-navy' : 'text-white'} hover:text-saffron`}>
                Sign In
              </Link>
              <Link 
                href="/register" 
                className="btn-primary text-sm px-6"
              >
                Get Started
                <ArrowRight className="w-4 h-4 inline ml-1" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
