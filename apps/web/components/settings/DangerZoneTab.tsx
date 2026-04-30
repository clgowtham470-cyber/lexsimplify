'use client';

import React, { useState } from 'react';
import { Trash2, UserX, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';
import ConfirmModal from '../ui/ConfirmModal';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { useSettings } from '@/contexts/SettingsContext';

export default function DangerZoneTab() {
  const { logout } = useAuth();
  const router = useRouter();
  const { closeSettings } = useSettings();
  const [deletingAll, setDeletingAll] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const handleDeleteAllDocs = async () => {
    setDeletingAll(true);
    try {
      await api.delete('/api/user/documents/all');
      toast.success('All documents deleted');
    } catch (err) {
      toast.error('Failed to delete documents');
    } finally {
      setDeletingAll(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await api.delete('/api/user/account');
      toast.success('Account deleted successfully');
      closeSettings();
      logout();
      router.push('/');
    } catch (err) {
      toast.error('Failed to delete account');
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-4 bg-red-50 rounded-2xl border border-red-100 flex items-start gap-4">
        <div className="p-2 bg-white rounded-xl text-red-600 shadow-sm">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-red-900">Be Careful</h4>
          <p className="text-xs text-red-600 mt-0.5">Actions here are permanent and cannot be undone. Please proceed with extreme caution.</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="p-5 border-2 border-red-100 rounded-2xl space-y-4">
          <div>
            <h4 className="text-sm font-bold text-navy">Delete All Documents</h4>
            <p className="text-xs text-gray-500 mt-1">This will permanently remove every analysis and document you have uploaded to LexSimplify.</p>
          </div>
          <button
            onClick={() => setShowDocsModal(true)}
            disabled={deletingAll}
            className="w-full py-3 px-4 border-2 border-red-200 text-red-600 font-bold rounded-xl hover:bg-red-50 transition-all flex items-center justify-center gap-2"
          >
            {deletingAll ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Clear My Storage
          </button>
        </div>

        <div className="p-5 bg-red-600 rounded-2xl space-y-4 text-white shadow-xl shadow-red-200">
          <div>
            <h4 className="text-sm font-bold">Delete My Account</h4>
            <p className="text-xs text-white/80 mt-1">Close your account and wipe all your data from our servers. You will be logged out immediately.</p>
          </div>
          <button
            onClick={() => setShowAccountModal(true)}
            className="w-full py-3 px-4 bg-white text-red-600 font-bold rounded-xl hover:bg-red-50 transition-all flex items-center justify-center gap-2"
          >
            <UserX className="w-4 h-4" />
            Delete Account Forever
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={showDocsModal}
        onClose={() => setShowDocsModal(false)}
        onConfirm={handleDeleteAllDocs}
        title="Delete all documents?"
        message="This will permanently erase your entire history. This action cannot be undone."
        confirmLabel="Yes, delete everything"
        type="danger"
      />

      <ConfirmModal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        onConfirm={handleDeleteAccount}
        title="Are you absolutely sure?"
        message="This will delete your account and all associated data permanently."
        confirmLabel="Delete Account"
        type="danger"
        requireText="DELETE"
      />
    </div>
  );
}
