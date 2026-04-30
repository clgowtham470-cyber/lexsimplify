'use client';

import React, { useState } from 'react';
import { Shield, Key, Loader2, Clock } from 'lucide-react';
import PasswordStrength from '../ui/PasswordStrength';
import toast from 'react-hot-toast';
import api from '@/lib/api';

export default function SecurityTab() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updating, setUpdating] = useState(false);

  const handleUpdate = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast.error('Please fill in all fields');
    }
    if (newPassword !== confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (newPassword.length < 8) {
      return toast.error('New password must be at least 8 characters');
    }

    setUpdating(true);
    try {
      await api.post('/api/user/change-password', { currentPassword, newPassword });
      toast.success('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update password');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-4 bg-navy/5 rounded-2xl border border-navy/10 flex items-start gap-4">
        <div className="p-2 bg-white rounded-xl text-navy shadow-sm">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-navy">Security Tip</h4>
          <p className="text-xs text-gray-500 mt-0.5">Use at least 8 characters with a mix of letters, numbers, and symbols.</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Current Password</label>
          <div className="relative">
            <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-navy/50 focus:border-navy outline-none transition-all"
              placeholder="••••••••"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">New Password</label>
          <div className="relative">
            <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-navy/50 focus:border-navy outline-none transition-all"
              placeholder="••••••••"
            />
          </div>
          <PasswordStrength password={newPassword} />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirm New Password</label>
          <div className="relative">
            <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-navy/50 focus:border-navy outline-none transition-all"
              placeholder="••••••••"
            />
          </div>
        </div>
      </div>

      <button
        onClick={handleUpdate}
        disabled={updating}
        className="w-full btn-secondary flex items-center justify-center gap-2"
      >
        {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Shield className="w-5 h-5" />}
        Update Password
      </button>

      <div className="pt-4 border-t border-gray-100">
        <div className="flex items-center justify-between text-[11px] text-gray-400 font-medium">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            Last login: Just now
          </div>
          <span>Active Session</span>
        </div>
      </div>
    </div>
  );
}
