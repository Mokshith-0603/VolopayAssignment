'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/my-rides', label: 'Upcoming' },
  { href: '/my-rides/hosting', label: 'Hosting' },
  { href: '/my-rides/drafts', label: 'Drafts' },
  { href: '/my-rides/history', label: 'History' },
];

export function MyRidesTabs() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-surface-border dark:border-brand-dark-border pb-3">
      {TABS.map((t) => {
        const active =
          t.href === '/my-rides'
            ? pathname === '/my-rides'
            : pathname?.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              'px-4 py-2 rounded-xl text-sm font-semibold transition-colors',
              active
                ? 'bg-brand-orange text-white shadow-soft'
                : 'text-ink-secondary dark:text-ink-dark-muted hover:bg-gray-100 dark:hover:bg-brand-dark-elevated'
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
