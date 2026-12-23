'use client';

import React from 'react';

interface AuthBufferProps {
  message?: string;
  submessage?: string;
  variant?: 'overlay' | 'page';
}

export function AuthBuffer({
  message = 'Authenticating...',
  submessage = 'Taking you straight in',
  variant = 'overlay',
}: AuthBufferProps) {
  const inner = (
    <div className="flex flex-col items-center gap-4 text-center px-6">
      {/* Dual-ring smooth spinner */}
      <div className="relative w-12 h-12 flex items-center justify-center" aria-hidden="true">
        <div className="absolute inset-0 rounded-full border-[3px] border-brand-orange/20" />
        <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-brand-orange border-r-brand-orange/60 animate-spin" />
        <div className="w-2.5 h-2.5 rounded-full bg-brand-orange animate-pulse" />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-heading font-bold text-brand-navy dark:text-white">
          {message}
        </p>
        {submessage && (
          <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">
            {submessage}
          </p>
        )}
      </div>

      {/* Smooth indeterminate progress bar */}
      <div className="w-44 h-1.5 rounded-full bg-brand-orange/15 overflow-hidden">
        <div className="h-full w-2/5 rounded-full bg-brand-orange animate-auth-progress" />
      </div>
    </div>
  );

  if (variant === 'page') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
        {inner}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-brand-dark-bg/80 backdrop-blur-sm transition-opacity duration-200"
      role="status"
      aria-live="polite"
    >
      <div className="card-surface py-8 px-10 shadow-elevated">
        {inner}
      </div>
    </div>
  );
}
