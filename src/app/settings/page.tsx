'use client';

import React from 'react';
import Link from 'next/link';
import { Moon, Sun, Plug, Shield } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useTheme } from '@/context/ThemeContext';

function SettingsContent() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
        Settings
      </h1>

      <div className="card-surface divide-y divide-surface-border dark:divide-brand-dark-border">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Moon className="w-5 h-5 text-brand-orange" /> : <Sun className="w-5 h-5 text-brand-orange" />}
            <div>
              <p className="font-semibold text-sm text-brand-navy dark:text-white">Appearance</p>
              <p className="text-xs text-ink-secondary">Current theme: {theme === 'dark' ? 'Dark' : 'Light'}</p>
            </div>
          </div>
          <button type="button" onClick={toggleTheme} className="btn-secondary text-xs py-2 px-3">
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Plug className="w-5 h-5 text-brand-orange" />
            <div>
              <p className="font-semibold text-sm text-brand-navy dark:text-white">Claude MCP Connector</p>
              <p className="text-xs text-ink-secondary">View URL, scopes, and revoke access.</p>
            </div>
          </div>
          <Link href="/connect-claude" className="btn-secondary text-xs py-2 px-3">
            Manage
          </Link>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="font-semibold text-sm text-brand-navy dark:text-white">Region &amp; Privacy</p>
              <p className="text-xs text-ink-secondary">Currency: INR · Timezone: Asia/Kolkata (IST) · Zero embedded AI</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}
