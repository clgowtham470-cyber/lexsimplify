'use client';

import React, { useState } from 'react';
import { Bell, Mail, Info, Save, Loader2, Lock } from 'lucide-react';
import Toggle from '../ui/Toggle';
import toast from 'react-hot-toast';
import api from '@/lib/api';

export default function NotificationsTab() {
  const [prefs, setPrefs] = useState({
    email_on_complete: true,
    weekly_summary: false,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/api/user/notifications', prefs);
      toast.success('Notification preferences saved');
    } catch (err) {
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-4">
        <div className="p-2 bg-white rounded-xl text-amber-600 shadow-sm">
          <Info className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-navy">Privacy Note</h4>
          <p className="text-xs text-gray-500 mt-0.5">We only send essential updates. We never share your email with third parties.</p>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors">
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center text-gray-400">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-navy">Analysis Alerts</h4>
              <p className="text-xs text-gray-500">Get an email when your document analysis is complete.</p>
            </div>
          </div>
          <Toggle 
            enabled={prefs.email_on_complete} 
            onChange={(val) => setPrefs(p => ({ ...p, email_on_complete: val }))} 
          />
        </div>

        <div className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors">
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center text-gray-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-navy">Weekly Summary</h4>
              <p className="text-xs text-gray-500">A wrap-up of hidden risks found in your documents this week.</p>
            </div>
          </div>
          <Toggle 
            enabled={prefs.weekly_summary} 
            onChange={(val) => setPrefs(p => ({ ...p, weekly_summary: val }))} 
          />
        </div>

        <div className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl opacity-60">
          <div className="flex gap-4">
            <div className="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center text-gray-300">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-navy">Security Alerts</h4>
              <p className="text-xs text-gray-500">Critical alerts about your account login and password changes.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Required</span>
            <Toggle enabled={true} onChange={() => {}} disabled />
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full btn-primary flex items-center justify-center gap-2"
      >
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        Save Preferences
      </button>
    </div>
  );
}
