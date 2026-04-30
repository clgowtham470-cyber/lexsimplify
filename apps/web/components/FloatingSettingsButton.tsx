'use client';

import React from 'react';
import { Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSettings } from '@/contexts/SettingsContext';

export default function FloatingSettingsButton() {
  const { openSettings } = useSettings();

  return (
    <div className="fixed bottom-6 left-6 z-[90] group">
      {/* Tooltip */}
      <div className="absolute bottom-full left-0 mb-3 px-3 py-1.5 bg-navy text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
        Settings
        <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-navy" />
      </div>

      <motion.button
        whileHover={{ scale: 1.1, rotate: 90 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => openSettings('account')}
        className="w-14 h-14 bg-navy text-white rounded-full flex items-center justify-center shadow-2xl shadow-navy/20 border-2 border-white/10 hover:bg-navy-700 transition-colors"
      >
        <Settings className="w-6 h-6" />
      </motion.button>
    </div>
  );
}
