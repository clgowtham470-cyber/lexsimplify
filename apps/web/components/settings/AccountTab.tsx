'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { userApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { User, Lock, Save, Camera, Loader2 } from 'lucide-react';

export default function AccountTab() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const handleSave = async () => {
    if (!name) return toast.error('Name is required');
    setSaving(true);
    try {
      const res = await userApi.updateProfile({ name });
      setUser(res.data.user);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col items-center">
        <div className="relative group">
          <div className="w-24 h-24 bg-gradient-to-br from-saffron to-saffron-600 rounded-3xl flex items-center justify-center text-white text-3xl font-bold shadow-xl shadow-saffron/20 border-4 border-white">
            {user ? getInitials(user.name) : <User className="w-10 h-10" />}
          </div>
          <button 
            onClick={() => toast('Coming soon', { icon: '📸' })}
            className="absolute -bottom-2 -right-2 p-2 bg-white rounded-xl shadow-lg border border-gray-100 text-navy hover:text-saffron transition-colors group-hover:scale-110"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>
        <h3 className="mt-4 text-lg font-bold text-navy">{user?.name}</h3>
        <p className="text-sm text-gray-500">{user?.email}</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-saffron/50 focus:border-saffron outline-none transition-all font-medium"
              placeholder="Your Name"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
          <div className="relative opacity-60">
            <Lock className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl cursor-not-allowed font-medium text-gray-500"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-gray-400 flex items-center gap-1">
            <Lock className="w-3 h-3" /> Email address cannot be changed for security reasons
          </p>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full btn-primary flex items-center justify-center gap-2"
      >
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        Save Changes
      </button>
    </div>
  );
}
