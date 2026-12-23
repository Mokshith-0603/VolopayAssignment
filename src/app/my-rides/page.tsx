'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Loader2, ArrowRight, PlusCircle } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { MyRidesTabs } from '@/components/MyRidesTabs';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { getUserBookings } from '@/lib/services/firestore-client';
import { formatISTDate, formatTime12h } from '@/lib/utils';
import { Booking } from '@/types';

function UpcomingContent() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getUserBookings(user.uid)
      .then((list) => setBookings(list.filter((b) => b.status === 'PENDING' || b.status === 'CONFIRMED')))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
            My Rides
          </h1>
          <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
            Manage your upcoming reservations, hosted rides, and Claude-created drafts.
          </p>
        </div>
        <Link href="/offer" className="btn-primary">
          <PlusCircle className="w-4 h-4" /> Offer a Ride
        </Link>
      </div>

      <MyRidesTabs />

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>
      ) : bookings.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <p className="font-heading font-bold text-lg text-brand-navy dark:text-white">No upcoming rides</p>
          <p className="text-sm text-ink-secondary">Search for a shared ride or request a private ride to get started.</p>
          <div className="flex justify-center gap-3 pt-1">
            <Link href="/pool" className="btn-primary">Find Shared Ride</Link>
            <Link href="/book" className="btn-secondary">Book Private Ride</Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Link
              key={b.bookingId}
              href={`/bookings/${b.bookingId}`}
              className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-brand-orange transition-colors block"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-brand-orange">{b.bookingReference}</span>
                  <StatusBadge status={b.status} />
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-brand-dark-elevated text-ink-secondary">
                    {b.bookingType} · {b.vehicleType}
                  </span>
                </div>
                <p className="text-base font-heading font-bold text-brand-navy dark:text-white">
                  {b.pickupLocation} → {b.destinationLocation}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-brand-orange" /> {formatISTDate(b.departureDate)}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-brand-orange" /> {formatTime12h(b.departureTime)} IST</span>
                  <span>{b.seatCount} seat{b.seatCount > 1 ? 's' : ''}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <p className="text-xl font-heading font-extrabold text-brand-navy dark:text-white">₹{b.totalAmount}</p>
                <ArrowRight className="w-4 h-4 text-brand-orange" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyRidesPage() {
  return (
    <ProtectedRoute>
      <UpcomingContent />
    </ProtectedRoute>
  );
}
