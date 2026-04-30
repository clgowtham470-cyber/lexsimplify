'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, User, Shield, Bell, Eye, FileText, AlertTriangle, 
  Settings, ChevronRight, LogOut 
} from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { useAuth } from '@/lib/auth-context';
import AccountTab from './settings/AccountTab';
import SecurityTab from './settings/SecurityTab';
import NotificationsTab from './settings/NotificationsTab';
import AppearanceTab from './settings/AppearanceTab';
import DocumentsTab from './settings/DocumentsTab';
import DangerZoneTab from './settings/DangerZoneTab';

export default function SettingsPanel() {
  const { isOpen, activeTab, closeSettings, openSettings } = useSettings();
  const { user, logout } = useAuth();

  const tabs = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Eye },
    { id: 'documents', label: 'My Documents', icon: FileText },
    { id: 'danger', label: 'Danger Zone', icon: AlertTriangle, danger: true },
  ];

  const ActiveTabComponent = {
    account: AccountTab,
    security: SecurityTab,
    notifications: NotificationsTab,
    appearance: AppearanceTab,
    documents: DocumentsTab,
    danger: DangerZoneTab,
  }[activeTab];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSettings}
            className="fixed inset-0 bg-navy/60 backdrop-blur-sm z-[100]"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 h-full w-full md:w-[420px] bg-white shadow-2xl z-[101] flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-heading font-bold text-navy flex items-center gap-2">
                  <Settings className="w-6 h-6 text-saffron" /> Settings
                </h2>
                <p className="text-xs text-gray-400 mt-1">{user?.email}</p>
              </div>
              <button
                onClick={closeSettings}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
              >
                <X className="w-6 h-6 text-gray-400" />
              </button>
            </div>

            <div className="flex-1 flex overflow-hidden">
              {/* Sidebar Tabs */}
              <div className="w-20 md:w-24 border-r border-gray-50 flex flex-col items-center py-6 gap-4">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => openSettings(tab.id as any)}
                      className={`relative group p-3 rounded-2xl transition-all ${
                        isActive 
                          ? 'bg-saffron/10 text-saffron' 
                          : 'text-gray-400 hover:text-navy hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                      {isActive && (
                        <motion.div
                          layoutId="activeTab"
                          className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-saffron rounded-r-full"
                        />
                      )}
                      <div className="absolute left-full ml-4 px-2 py-1 bg-navy text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10 shadow-xl">
                        {tab.label}
                      </div>
                    </button>
                  );
                })}
                
                <div className="mt-auto pt-6 border-t border-gray-50">
                  <button
                    onClick={() => { closeSettings(); logout(); }}
                    className="p-3 text-gray-400 hover:text-red-500 transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <div className="mb-8">
                  <h3 className="text-xl font-heading font-bold text-navy capitalize">{activeTab}</h3>
                  <div className="h-1 w-12 bg-saffron rounded-full mt-1.5" />
                </div>
                
                {ActiveTabComponent && <ActiveTabComponent />}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
