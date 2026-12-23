'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, Loader2, Car, AlertCircle, XCircle } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { cancelBooking, getBookingById } from '@/lib/services/firestore-client';
import { formatISTDate, formatTime12h } from '@/lib/utils';
import { Booking } from '@/types';

function BookingDetailContent() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.id) return;
    getBookingById(params.id)
      .then((b) => setBooking(b))
      .catch(() => setError('Unable to load booking.'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  const handleCancel = async () => {
    if (!user || !booking) return;
    if (!window.confirm('Cancel this booking? If this is a shared ride, your reserved seats will be restored.')) {
      return;
    }
    setCancelling(true);
    setError('');
    try {
      await cancelBooking(booking.bookingId, user.uid);
      const updated = await getBookingById(booking.bookingId);
      setBooking(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-heading font-bold">Booking not found</h1>
        <Link href="/my-rides" className="btn-primary">Go to My Rides</Link>
      </div>
    );
  }

  const canCancel = booking.status === 'PENDING' || booking.status === 'CONFIRMED';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      <Link
        href="/my-rides"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-orange"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Rides
      </Link>

      <div className="card-surface p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-ink-secondary">Booking Reference</p>
            <h1 className="text-2xl font-heading font-extrabold font-mono text-brand-orange">
              {booking.bookingReference}
            </h1>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-4 rounded-xl bg-surface-page dark:bg-brand-dark-elevated space-y-2">
          <p className="text-sm font-bold text-brand-navy dark:text-white">
            {booking.pickupLocation} → {booking.destinationLocation}
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-ink-secondary dark:text-ink-dark-muted">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-brand-orange" /> {formatISTDate(booking.departureDate)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-brand-orange" /> {formatTime12h(booking.departureTime)} IST
            </span>
            <span className="inline-flex items-center gap-1">
              <Car className="w-3.5 h-3.5 text-brand-orange" /> {booking.bookingType} · {booking.vehicleType}
            </span>
          </div>
        </div>

        <div className="space-y-2 text-sm border-t border-surface-border dark:border-brand-dark-border pt-4">
          <div className="flex justify-between">
            <span className="text-ink-secondary">Passenger</span>
            <span className="font-medium">{booking.passengerName}</span>
          </div>
          {booking.hostName && (
            <div className="flex justify-between">
              <span className="text-ink-secondary">{booking.bookingType === 'SHARED' ? 'Host' : 'Driver'}</span>
              <span className="font-medium">{booking.hostName}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-ink-secondary">Seats</span>
            <span className="font-medium">{booking.seatCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-secondary">Platform fee</span>
            <span className="font-medium">₹{Math.round(booking.platformFeePaise / 100)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-surface-border dark:border-brand-dark-border text-base font-heading font-extrabold">
            <span>Total Amount</span>
            <span className="text-brand-orange">₹{booking.totalAmount}</span>
          </div>
        </div>

        {booking.notes && (
          <p className="text-xs text-ink-secondary">
            <strong>Notes:</strong> {booking.notes}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          {booking.rideId && (
            <Link href={`/pool/${booking.rideId}`} className="btn-secondary">
              View Ride
            </Link>
          )}
          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30 ml-auto"
            >
              {cancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
              Cancel Booking
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BookingDetailPage() {
  return (
    <ProtectedRoute>
      <BookingDetailContent />
    </ProtectedRoute>
  );
}
