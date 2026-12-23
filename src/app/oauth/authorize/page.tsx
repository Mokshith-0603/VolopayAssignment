'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Loader2, Check, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthBuffer } from '@/components/AuthBuffer';
import { Logo } from '@/components/Logo';

const SCOPE_LABELS = [
  { key: 'profile:read', desc: 'Read your basic WeGoVroom profile' },
  { key: 'rides:read', desc: 'Search published shared rides & fare estimates' },
  { key: 'drafts:read', desc: 'View your unpublished ride drafts' },
  { key: 'drafts:write', desc: 'Create and edit ride drafts (requires your confirmation to publish)' },
  { key: 'bookings:read', desc: 'Check your bookings and live hosted-ride seat counts' },
];

function AuthorizeContent() {
  const params = useSearchParams();
  const { user, profile, loading, getIdToken } = useAuth();
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState('');

  const clientId = params.get('client_id') || 'claude-connector';
  const redirectUri = params.get('redirect_uri') || '';
  const state = params.get('state') || '';
  const codeChallenge = params.get('code_challenge') || '';

  const handleApprove = async () => {
    if (!user || !redirectUri) {
      setError('Missing redirect_uri or user session.');
      return;
    }
    setApproving(true);
    setError('');
    try {
      const idToken = await getIdToken();
      const res = await fetch('/api/oauth/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken,
          uid: user.uid,
          email: user.email,
          name: profile?.fullName || user.displayName || 'WeGoVroom User',
          clientId,
          clientName: 'Claude MCP Connector',
          redirectUri,
          codeChallenge,
          scopes: SCOPE_LABELS.map((s) => s.key),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval failed');

      const target = new URL(redirectUri);
      target.searchParams.set('code', data.code);
      if (state) target.searchParams.set('state', state);
      window.location.href = target.toString();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to authorize connector.');
      setApproving(false);
    }
  };

  const handleDeny = () => {
    if (!redirectUri) {
      window.location.href = '/connect-claude';
      return;
    }
    const target = new URL(redirectUri);
    target.searchParams.set('error', 'access_denied');
    if (state) target.searchParams.set('state', state);
    window.location.href = target.toString();
  };

  if (loading) {
    return (
      <AuthBuffer
        variant="page"
        message="Checking your session..."
        submessage="Preparing Claude MCP authorization"
      />
    );
  }

  if (!user) {
    const returnTo = encodeURIComponent(`/oauth/authorize?${params.toString()}`);
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="card-surface max-w-md w-full p-8 text-center space-y-4">
          <div className="flex justify-center"><Logo size="md" /></div>
          <h1 className="text-xl font-heading font-extrabold">Sign in to authorize Claude</h1>
          <p className="text-sm text-ink-secondary">
            Please sign in to your WeGoVroom account to connect it with Claude via MCP.
          </p>
          <Link href={`/login?next=${returnTo}`} className="btn-primary w-full">
            Sign In to Continue
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-10">
      <div className="card-surface max-w-lg w-full p-7 sm:p-8 space-y-6">
        <div className="flex justify-center"><Logo size="md" /></div>
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-heading font-extrabold text-brand-navy dark:text-white">
            Authorize Claude MCP
          </h1>
          <p className="text-sm text-ink-secondary">
            Connect <strong>{user.email}</strong> to your Claude custom connector.
          </p>
        </div>

        <div className="space-y-2.5 p-4 rounded-xl bg-surface-page dark:bg-brand-dark-elevated">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            Requested Permissions
          </p>
          {SCOPE_LABELS.map((s) => (
            <div key={s.key} className="flex items-start gap-2.5 text-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{s.desc}</span>
            </div>
          ))}
        </div>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/30 p-3 rounded-xl">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={handleDeny} className="btn-secondary flex-1">
            <X className="w-4 h-4" /> Cancel
          </button>
          <button type="button" disabled={approving} onClick={handleApprove} className="btn-primary flex-1">
            {approving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Approve &amp; Connect
          </button>
        </div>

        <p className="text-[11px] text-center text-ink-secondary">
          Claude cannot publish rides or consume seat inventory without your confirmation on WeGoVroom.
          You can revoke this access anytime on /connect-claude.
        </p>
      </div>
    </div>
  );
}

export default function OAuthAuthorizePage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>}>
      <AuthorizeContent />
    </Suspense>
  );
}
