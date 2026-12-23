'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Navigation, Loader2 } from 'lucide-react';
import { searchPresetLocations } from '@/lib/locations';
import { PresetLocation } from '@/types';
import { cn } from '@/lib/utils';

interface LocationInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  dotColor?: 'orange' | 'navy' | 'green';
  showCurrentLocation?: boolean;
  className?: string;
  required?: boolean;
}

export function LocationInput({
  label,
  placeholder = 'Search location...',
  value,
  onChange,
  dotColor = 'orange',
  showCurrentLocation = false,
  className,
  required,
}: LocationInputProps) {
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const suggestions = searchPresetLocations(value, 6);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (loc: PresetLocation) => {
    onChange(loc.name);
    setOpen(false);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        // Map closest campus/city hub for clean demo UX
        onChange('Koramangala, Bengaluru');
        setLocating(false);
        setOpen(false);
      },
      () => {
        setLocating(false);
      },
      { timeout: 5000 }
    );
  };

  const dotClass =
    dotColor === 'green'
      ? 'bg-emerald-500'
      : dotColor === 'navy'
      ? 'bg-brand-navy dark:bg-sky-400'
      : 'bg-brand-orange';

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      {label && (
        <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <span className={cn('w-2.5 h-2.5 rounded-full absolute left-3.5 pointer-events-none', dotClass)} />
        <input
          type="text"
          value={value}
          required={required}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full h-11 pl-9 pr-10 rounded-xl border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-elevated text-sm text-brand-navy dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange transition-all"
        />
        {showCurrentLocation && (
          <button
            type="button"
            title="Use current location"
            onClick={handleUseCurrentLocation}
            className="absolute right-2.5 p-1.5 rounded-lg text-ink-secondary hover:text-brand-orange hover:bg-brand-orange-tint dark:hover:bg-brand-orange/15 transition-colors"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card shadow-elevated z-50 overflow-hidden">
          {suggestions.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(loc)}
              className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-brand-orange-tint/60 dark:hover:bg-brand-dark-elevated transition-colors"
            >
              <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-brand-navy dark:text-white truncate">
                  {loc.name}
                </p>
                <p className="text-xs text-ink-secondary dark:text-ink-dark-muted truncate">
                  {loc.address}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
