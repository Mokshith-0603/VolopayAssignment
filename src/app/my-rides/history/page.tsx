'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Calendar } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { MyRidesTabs } from '@/components/MyRidesTabs';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { getUserBookings } from '@/lib/services/firestore-client';
import { formatISTDate } from '@/lib/utils';
import { Booking } from '@/types';

function HistoryContent() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getUserBookings(user.uid)
      .then((list) => setBookings(list.filter((b) => b.status === 'COMPLETED' || b.status === 'CANCELLED')))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
          Ride History
        </h1>
        <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
          Past completed and cancelled bookings.
        </p>
      </div>

      <MyRidesTabs />

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>
      ) : bookings.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-ink-secondary">
          No past bookings yet.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <Link
              key={b.bookingId}
              href={`/bookings/${b.bookingId}`}
              className="card-surface p-5 flex items-center justify-between gap-4 hover:border-brand-orange/50 block"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-ink-secondary">{b.bookingReference}</span>
                  <StatusBadge status={b.status} />
                </div>
                <p className="font-semibold text-brand-navy dark:text-white">
                  {b.pickupLocation} → {b.destinationLocation}
                </p>
                <p className="text-xs text-ink-secondary inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {formatISTDate(b.departureDate)} · {b.bookingType}
                </p>
              </div>
              <p className="text-lg font-heading font-bold">₹{b.totalAmount}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <ProtectedRoute>
      <HistoryContent />
    </ProtectedRoute>
  );
}
