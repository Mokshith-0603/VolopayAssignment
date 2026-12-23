'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, CheckCircle2, Mail } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { updateUserProfileFields } from '@/lib/services/firestore-client';
import { AccountType, VehicleType } from '@/types';

function ProfileContent() {
  const { user, profile, refreshProfile, resendVerificationEmail } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('BOTH');
  const [preferredVehicle, setPreferredVehicle] = useState<VehicleType>('MINI');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhoneNumber(profile.phoneNumber || '');
      setAccountType(profile.accountType || 'BOTH');
      setPreferredVehicle(profile.preferredVehicle || 'MINI');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSaved(false);
    await updateUserProfileFields(user.uid, {
      fullName,
      phoneNumber,
      accountType,
      preferredVehicle,
    });
    await refreshProfile();
    setSaving(false);
    setSaved(true);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
        My Profile
      </h1>

      {user && !user.emailVerified && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4" />
            <span>Your email ({user.email}) is not yet verified.</span>
          </div>
          <button
            type="button"
            onClick={async () => {
              await resendVerificationEmail();
              setVerifySent(true);
            }}
            className="font-semibold text-brand-orange underline"
          >
            {verifySent ? 'Verification email sent!' : 'Resend email'}
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="card-surface p-6 space-y-4">
        {saved && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4" /> Profile updated in Firestore.
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-ink-secondary mb-1">Full Name</label>
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" required />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink-secondary mb-1">Email</label>
          <input type="email" value={user?.email || ''} disabled className="input-field opacity-60 cursor-not-allowed" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink-secondary mb-1">Phone Number</label>
          <input type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="input-field" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Account Type</label>
            <select value={accountType} onChange={(e) => setAccountType(e.target.value as AccountType)} className="input-field">
              <option value="PASSENGER">Passenger</option>
              <option value="HOST">Ride Host</option>
              <option value="BOTH">Both</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1">Preferred Vehicle</label>
            <select value={preferredVehicle} onChange={(e) => setPreferredVehicle(e.target.value as VehicleType)} className="input-field">
              <option value="BIKE">Bike</option>
              <option value="AUTO">Auto</option>
              <option value="MINI">Mini</option>
              <option value="SEDAN">Sedan</option>
              <option value="SUV">SUV</option>
            </select>
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}
