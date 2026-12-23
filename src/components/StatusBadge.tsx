import React from 'react';
import { cn } from '@/lib/utils';

const STYLES: Record<string, { label: string; className: string }> = {
  PUBLISHED: {
    label: 'Published',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  CONFIRMED: {
    label: 'Confirmed',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  COMPLETED: {
    label: 'Completed',
    className: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  DRAFT: {
    label: 'Draft',
    className: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  },
  FULL: {
    label: 'Full',
    className: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  },
  CANCELLED: {
    label: 'Cancelled',
    className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  },
  CLAUDE_MCP: {
    label: 'Created via Claude',
    className: 'bg-brand-orange-tint text-brand-orange-deep border-brand-orange/30 dark:bg-brand-orange/20 dark:text-brand-orange-light dark:border-brand-orange/40',
  },
  WEBSITE: {
    label: 'Created on Web',
    className: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-brand-dark-elevated dark:text-ink-dark-muted dark:border-brand-dark-border',
  },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const cfg = STYLES[status] || {
    label: status,
    className: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-brand-dark-elevated dark:text-ink-dark-muted dark:border-brand-dark-border',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap',
        cfg.className,
        className
      )}
    >
      {cfg.label}
    </span>
  );
}
