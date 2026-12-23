import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

export function Footer() {
  return (
    <footer className="border-t border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Logo size="md" showTagline />
            <p className="text-sm text-ink-secondary dark:text-ink-dark-muted max-w-md leading-relaxed">
              Your complete everyday mobility platform. Book private rides, share journeys, and
              manage real travel inventory through your existing Claude account via MCP — with zero
              embedded AI inside the app.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-navy dark:text-white mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-ink-secondary dark:text-ink-dark-muted">
              <li><Link href="/pool" className="hover:text-brand-orange transition-colors">Find a Shared Ride</Link></li>
              <li><Link href="/book" className="hover:text-brand-orange transition-colors">Book a Private Ride</Link></li>
              <li><Link href="/offer" className="hover:text-brand-orange transition-colors">Offer a Ride</Link></li>
              <li><Link href="/driver" className="hover:text-brand-orange transition-colors">Driver Hub</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-navy dark:text-white mb-3">
              Connect &amp; Info
            </h4>
            <ul className="space-y-2 text-sm text-ink-secondary dark:text-ink-dark-muted">
              <li><Link href="/connect-claude" className="hover:text-brand-orange transition-colors">Connect Claude (MCP)</Link></li>
              <li><Link href="/#how-it-works" className="hover:text-brand-orange transition-colors">How It Works</Link></li>
              <li><Link href="/my-rides/drafts" className="hover:text-brand-orange transition-colors">My Drafts</Link></li>
              <li><span className="text-xs opacity-75">Available across India · Featured Hub: Bengaluru</span></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-surface-border dark:border-brand-dark-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-secondary dark:text-ink-dark-muted">
          <p>© {new Date().getFullYear()} WeGoVroom. All rights reserved. Currency: INR · Timezone: IST (Asia/Kolkata).</p>
          <p>Zero embedded AI · Connected to Claude via official MCP protocol.</p>
        </div>
      </div>
    </footer>
  );
}
