'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  Plug,
  ShieldCheck,
  Trash2,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getUserMcpConnections,
  revokeMcpConnection,
} from '@/lib/services/firestore-client';
import { formatRelativeTime } from '@/lib/utils';
import { McpConnection } from '@/types';

const EXAMPLE_PROMPTS = [
  "I'm travelling from Koramangala, Bengaluru to Kempegowda International Airport this Friday at 5 PM. I have three empty seats in my car. I want to charge ₹250 per person. The pickup point is Sony World Signal. Create a friendly description and save this as a draft.",
  'Find shared rides from Indiranagar, Bengaluru to Whitefield tomorrow morning with at least 2 seats under ₹200.',
  'Compare a private ride quote with available shared rides from Electronic City to KSR Bengaluru Railway Station.',
  'How many seats are available on my published ride to Kempegowda International Airport?',
];

export default function ConnectClaudePage() {
  const { user } = useAuth();
  const [mcpUrl, setMcpUrl] = useState('https://your-domain.com/api/mcp');
  const [copied, setCopied] = useState(false);
  const [connections, setConnections] = useState<McpConnection[]>([]);
  const [loadingConn, setLoadingConn] = useState(false);

  useEffect(() => {
    const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
    if (envUrl && !envUrl.includes('localhost')) {
      setMcpUrl(`${envUrl}/api/mcp`);
    } else if (typeof window !== 'undefined') {
      setMcpUrl(`${window.location.origin}/api/mcp`);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoadingConn(true);
    getUserMcpConnections(user.uid)
      .then((list) => setConnections(list.filter((c) => !c.revokedAt)))
      .catch(() => setConnections([]))
      .finally(() => setLoadingConn(false));
  }, [user]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(mcpUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRevoke = async (id: string) => {
    if (!window.confirm('Revoke this Claude MCP connection?')) return;
    await revokeMcpConnection(id);
    setConnections((prev) => prev.filter((c) => c.connectionId !== id));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-orange-tint dark:bg-brand-orange/15 text-xs font-semibold text-brand-orange-deep dark:text-brand-orange-light">
          <Plug className="w-3.5 h-3.5" />
          Official Remote MCP Integration
        </div>
        <h1 className="text-3xl sm:text-4xl font-heading font-extrabold text-brand-navy dark:text-white">
          Your mobility, connected to Claude.
        </h1>
        <p className="text-sm sm:text-base text-ink-secondary dark:text-ink-dark-muted max-w-2xl leading-relaxed">
          Use your existing Claude account to discover rides, prepare bookings, and manage your
          journeys. Zero AI runs inside WeGoVroom.
        </p>
      </div>

      {/* 3-Step setup */}
      <div className="space-y-4">
        <div className="card-surface p-6 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs font-bold flex items-center justify-center">
              1
            </span>
            <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
              Sign in to WeGoVroom
            </h2>
          </div>
          {user ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-300 pl-10 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Signed in as <strong>{user.email}</strong>
            </p>
          ) : (
            <div className="pl-10 flex items-center gap-3">
              <p className="text-sm text-ink-secondary">Sign in so OAuth can bind Claude to your account.</p>
              <Link href="/login?next=/connect-claude" className="btn-primary py-2 px-4 text-xs">
                Sign In <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        <div className="card-surface p-6 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs font-bold flex items-center justify-center">
              2
            </span>
            <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
              Copy the remote MCP server URL
            </h2>
          </div>
          <div className="pl-10 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <code className="flex-1 px-4 py-3 rounded-xl bg-brand-navy text-brand-orange-light text-xs sm:text-sm font-mono overflow-x-auto">
                {mcpUrl}
              </code>
              <button type="button" onClick={handleCopy} className="btn-primary shrink-0">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy URL'}
              </button>
            </div>
            <p className="text-xs text-ink-secondary">
              Note: Copying the URL does not mark Claude as connected. Connection status appears below only after OAuth authorization succeeds.
            </p>
          </div>
        </div>

        <div className="card-surface p-6 space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs font-bold flex items-center justify-center">
              3
            </span>
            <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
              Add WeGoVroom as a custom connector in Claude
            </h2>
          </div>
          <ol className="pl-10 space-y-1.5 text-sm text-ink-secondary list-decimal list-inside">
            <li>Open Claude → <strong>Settings → Connectors → Add custom connector</strong>.</li>
            <li>Paste the remote MCP server URL copied above.</li>
            <li>Click <strong>Connect</strong> and approve access on WeGoVroom&apos;s OAuth screen.</li>
          </ol>
        </div>
      </div>

      {/* Verifiable Connection Status */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
            Active MCP Connections
          </h2>
          {user && (
            <span className="text-xs font-semibold text-ink-secondary">
              {connections.length} verified active
            </span>
          )}
        </div>

        {!user ? (
          <p className="text-sm text-ink-secondary">Sign in to inspect your authorized Claude connectors.</p>
        ) : loadingConn ? (
          <Loader2 className="w-5 h-5 animate-spin text-brand-orange" />
        ) : connections.length === 0 ? (
          <div className="p-4 rounded-xl bg-surface-page dark:bg-brand-dark-elevated text-xs text-ink-secondary flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>
              No active OAuth connection recorded yet for this account. Complete Step 3 in Claude to authorize access.
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {connections.map((c) => (
              <div
                key={c.connectionId}
                className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-brand-navy dark:text-white">
                    {c.clientName || c.clientId}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Scopes: {c.scopes.join(', ')} · Last active {formatRelativeTime(c.lastUsedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevoke(c.connectionId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 border border-red-200 dark:border-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Disconnect
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clear human-in-the-loop note */}
      <div className="p-5 rounded-2xl bg-brand-orange-tint/70 dark:bg-brand-orange/15 border border-brand-orange/30 text-sm text-brand-navy dark:text-white font-medium">
        &ldquo;Claude understands your request. WeGoVroom saves and manages your ride. You review and
        confirm before anything is published or booked.&rdquo;
      </div>

      {/* Example prompts */}
      <div className="space-y-3">
        <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
          Example Prompts for Claude
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {EXAMPLE_PROMPTS.map((p, idx) => (
            <div key={idx} className="card-surface p-4 text-xs text-ink-secondary leading-relaxed">
              &ldquo;{p}&rdquo;
            </div>
          ))}
        </div>
      </div>

      <div className="text-xs text-ink-secondary space-y-1">
        <p className="font-semibold text-brand-navy dark:text-white">Troubleshooting</p>
        <p>• Ensure your deployed URL uses HTTPS (required by Claude custom remote connectors).</p>
        <p>• Discovery endpoints: <code>/.well-known/oauth-protected-resource</code> and <code>/.well-known/oauth-authorization-server</code>.</p>
        <p>• Check <Link href="/my-rides/drafts" className="text-brand-orange underline">My Rides → Drafts</Link> immediately after asking Claude to save a draft.</p>
      </div>
    </div>
  );
}
