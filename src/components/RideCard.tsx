import React from 'react';
import Link from 'next/link';
import { Calendar, Clock, Car, Users, ArrowRight } from 'lucide-react';
import { Ride } from '@/types';
import { formatINR, formatISTDate, formatTime12h } from '@/lib/utils';
import { VEHICLE_CONFIGS } from '@/lib/pricing';
import { StatusBadge } from '@/components/StatusBadge';

export function RideCard({ ride }: { ride: Ride }) {
  const vehicleLabel = VEHICLE_CONFIGS[ride.vehicleType]?.label || ride.vehicleType;

  return (
    <div className="card-surface p-5 hover:border-brand-orange/50 hover:shadow-elevated transition-all flex flex-col justify-between gap-4">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-brand-navy dark:bg-brand-orange/20 text-white dark:text-brand-orange text-sm font-bold flex items-center justify-center shrink-0">
              {(ride.hostName || 'H').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-brand-navy dark:text-white truncate">
                {ride.hostName || 'Community Host'}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-ink-secondary dark:text-ink-dark-muted">
                <Car className="w-3.5 h-3.5" />
                <span>{vehicleLabel}{ride.vehicleModel ? ` · ${ride.vehicleModel}` : ''}</span>
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-lg font-heading font-extrabold text-brand-orange leading-tight">
              {formatINR(ride.pricePerSeat)}
            </p>
            <p className="text-[11px] text-ink-secondary dark:text-ink-dark-muted">
              {ride.pricePerSeat === 0 ? 'Shared freely' : 'per seat'}
            </p>
          </div>
        </div>

        {/* Compact route visualization */}
        <div className="flex gap-3 items-stretch pl-0.5">
          <div className="flex flex-col items-center py-1">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-orange shrink-0" />
            <span className="w-0.5 flex-1 bg-surface-border dark:bg-brand-dark-border my-1" />
            <span className="w-2.5 h-2.5 rounded-sm bg-brand-navy dark:bg-sky-400 shrink-0" />
          </div>
          <div className="space-y-2 min-w-0 flex-1">
            <div>
              <p className="text-sm font-semibold text-brand-navy dark:text-white truncate">
                {ride.pickupLocation}
              </p>
              {ride.meetingPoint && (
                <p className="text-[11px] text-ink-secondary dark:text-ink-dark-muted truncate">
                  Meet at: {ride.meetingPoint}
                </p>
              )}
            </div>
            <p className="text-sm font-semibold text-brand-navy dark:text-white truncate">
              {ride.destinationLocation}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary dark:text-ink-dark-muted pt-1">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-brand-orange" />
            {formatISTDate(ride.departureDate)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-brand-orange" />
            {formatTime12h(ride.departureTime)} IST
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <strong className="text-brand-navy dark:text-white">{ride.availableSeats}</strong> / {ride.totalSeats} seats left
          </span>
        </div>

        {ride.description && (
          <p className="text-xs text-ink-secondary dark:text-ink-dark-muted line-clamp-2 leading-relaxed">
            {ride.description}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-border dark:border-brand-dark-border">
        <div className="flex items-center gap-1.5">
          <StatusBadge status={ride.status} />
          {ride.source === 'CLAUDE_MCP' && <StatusBadge status="CLAUDE_MCP" />}
        </div>
        <Link
          href={`/pool/${ride.rideId}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-brand-orange hover:bg-brand-orange-deep text-white transition-colors"
        >
          {ride.availableSeats > 0 && ride.status === 'PUBLISHED' ? 'Reserve Seat' : 'View Details'}
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
