import React from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function Logo({ className, size = 'md', showTagline = false }: LogoProps) {
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';
  const imgSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-9 h-9';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'rounded-xl bg-white ring-1 ring-black/10 dark:ring-white/15 shadow-sm overflow-hidden shrink-0 flex items-center justify-center p-0.5',
          imgSize
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.jpeg"
          alt="WeGoVroom logo"
          className="w-full h-full object-contain"
        />
      </div>
      <div className="flex flex-col leading-none">
        <span className={cn('font-heading font-extrabold tracking-tight', textSize)}>
          <span className="text-brand-navy dark:text-white">WeGo</span>
          <span className="text-brand-orange">Vroom</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-ink-secondary dark:text-ink-dark-muted mt-0.5">
            Ride Together. Go Further.
          </span>
        )}
      </div>
    </div>
  );
}
