'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Users,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getRideById, reserveSharedRideSeats } from '@/lib/services/firestore-client';
import { calculateSharedBookingTotal, VEHICLE_CONFIGS } from '@/lib/pricing';
import { formatINR, formatISTDate, formatTime12h } from '@/lib/utils';
import { StatusBadge } from '@/components/StatusBadge';
import { Ride } from '@/types';

const RouteMap = dynamic(() => import('@/components/RouteMap'), { ssr: false });

export default function PoolDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, profile } = useAuth();

  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [seatCount, setSeatCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState('');
  const [successBookingId, setSuccessBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    getRideById(params.id)
      .then((r) => setRide(r))
      .catch(() => setError('Unable to load ride details.'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-heading font-bold text-brand-navy dark:text-white">
          Ride not found
        </h1>
        <p className="text-sm text-ink-secondary">This shared ride may have been removed or cancelled.</p>
        <Link href="/pool" className="btn-primary">Back to Shared Rides</Link>
      </div>
    );
  }

  const isHost = user?.uid === ride.hostId;
  const totals = calculateSharedBookingTotal(ride.pricePerSeatPaise, seatCount);

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/pool/${ride.rideId}`)}`);
      return;
    }
    setError('');
    setReserving(true);
    try {
      const booking = await reserveSharedRideSeats({
        rideId: ride.rideId,
        userId: user.uid,
        passengerName: profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Passenger',
        passengerEmail: user.email || '',
        seatCount,
        notes,
      });
      setSuccessBookingId(booking.bookingId);
      // Reload ride to show live updated seat inventory
      const updated = await getRideById(ride.rideId);
      if (updated) setRide(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reserve seat.');
    } finally {
      setReserving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        href="/pool"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-orange transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to shared rides
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="card-surface p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={ride.status} />
                {ride.source === 'CLAUDE_MCP' && <StatusBadge status="CLAUDE_MCP" />}
              </div>
              <span className="text-xs font-mono text-ink-secondary">{ride.rideId}</span>
            </div>

            <div className="flex gap-3.5 items-stretch">
              <div className="flex flex-col items-center py-1">
                <span className="w-3 h-3 rounded-full bg-brand-orange shrink-0" />
                <span className="w-0.5 flex-1 bg-surface-border dark:bg-brand-dark-border my-1.5" />
                <span className="w-3 h-3 rounded-sm bg-brand-navy dark:bg-sky-400 shrink-0" />
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-ink-secondary">Pickup</p>
                  <h1 className="text-xl font-heading font-bold text-brand-navy dark:text-white">
                    {ride.pickupLocation}
                  </h1>
                  {ride.meetingPoint && (
                    <p className="text-xs text-brand-orange font-medium mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Meeting point: {ride.meetingPoint}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-ink-secondary">Destination</p>
                  <p className="text-xl font-heading font-bold text-brand-navy dark:text-white">
                    {ride.destinationLocation}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-surface-border dark:border-brand-dark-border text-sm">
              <div className="flex items-center gap-2 text-ink-secondary dark:text-ink-dark-muted">
                <Calendar className="w-4 h-4 text-brand-orange shrink-0" />
                <span>{formatISTDate(ride.departureDate)}</span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary dark:text-ink-dark-muted">
                <Clock className="w-4 h-4 text-brand-orange shrink-0" />
                <span>{formatTime12h(ride.departureTime)} IST</span>
              </div>
              <div className="flex items-center gap-2 text-ink-secondary dark:text-ink-dark-muted">
                <Car className="w-4 h-4 text-brand-orange shrink-0" />
                <span>{VEHICLE_CONFIGS[ride.vehicleType]?.label || ride.vehicleType}</span>
              </div>
            </div>

            {ride.description && (
              <div className="p-4 rounded-xl bg-surface-page dark:bg-brand-dark-elevated text-sm text-ink-primary dark:text-ink-dark leading-relaxed">
                {ride.description}
              </div>
            )}

            {ride.pickupInstructions && (
              <div className="text-xs text-ink-secondary dark:text-ink-dark-muted">
                <strong className="text-brand-navy dark:text-white">Pickup instructions:</strong>{' '}
                {ride.pickupInstructions}
              </div>
            )}

            <div className="flex items-center gap-3 pt-3 border-t border-surface-border dark:border-brand-dark-border">
              <div className="w-10 h-10 rounded-full bg-brand-navy text-white font-bold flex items-center justify-center">
                {(ride.hostName || 'H').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-brand-navy dark:text-white">
                  Hosted by {ride.hostName}
                </p>
                <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">
                  Community ride host
                </p>
              </div>
            </div>
          </div>

          <RouteMap
            pickup={ride.pickupCoordinates}
            destination={ride.destinationCoordinates}
            pickupLabel={ride.pickupLocation}
            destinationLabel={ride.destinationLocation}
            height="280px"
          />
        </div>

        {/* Reservation panel */}
        <div className="lg:col-span-5">
          <div className="card-surface p-6 space-y-5 sticky top-24">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-3xl font-heading font-extrabold text-brand-orange">
                  {formatINR(ride.pricePerSeat)}
                </p>
                <p className="text-xs text-ink-secondary">per seat (demo fare)</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-heading font-bold text-brand-navy dark:text-white flex items-center gap-1.5 justify-end">
                  <Users className="w-4 h-4 text-emerald-600" />
                  {ride.availableSeats} / {ride.totalSeats}
                </p>
                <p className="text-xs text-ink-secondary">seats available</p>
              </div>
            </div>

            {successBookingId && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  Seat reserved successfully!
                </div>
                <p className="text-xs text-emerald-700/90 dark:text-emerald-200/90">
                  Live Firestore inventory updated. There are now{' '}
                  <strong>{ride.availableSeats}</strong> seat{ride.availableSeats === 1 ? '' : 's'} remaining.
                </p>
                <Link
                  href={`/bookings/${successBookingId}`}
                  className="inline-block text-xs font-semibold text-brand-orange underline mt-1"
                >
                  View booking details →
                </Link>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {isHost ? (
              <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-200 space-y-2">
                <p className="font-semibold">You are the host of this ride.</p>
                <p>Hosts cannot reserve seats on their own listing. Manage passengers in My Rides → Hosting.</p>
                <Link href="/my-rides/hosting" className="inline-block font-semibold text-brand-orange underline">
                  Manage hosted ride →
                </Link>
              </div>
            ) : ride.availableSeats <= 0 || ride.status !== 'PUBLISHED' ? (
              <div className="p-4 rounded-xl bg-gray-100 dark:bg-brand-dark-elevated text-sm text-center font-semibold text-ink-secondary">
                No seats available for reservation.
              </div>
            ) : (
              <form onSubmit={handleReserve} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Number of seats
                  </label>
                  <select
                    value={seatCount}
                    onChange={(e) => setSeatCount(Number(e.target.value))}
                    className="input-field"
                  >
                    {Array.from({ length: ride.availableSeats }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'seat' : 'seats'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Note for host (optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Carrying one small backpack"
                    className="input-field"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-surface-page dark:bg-brand-dark-elevated space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">
                      Ride fare ({seatCount} × {formatINR(ride.pricePerSeat)})
                    </span>
                    <span className="font-medium text-brand-navy dark:text-white">
                      ₹{Math.round(totals.baseAmountPaise / 100)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Platform fee (demo: ₹5/seat)</span>
                    <span className="font-medium text-brand-navy dark:text-white">
                      ₹{Math.round(totals.platformFeePaise / 100)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-surface-border dark:border-brand-dark-border text-sm font-bold">
                    <span className="text-brand-navy dark:text-white">Total</span>
                    <span className="text-brand-orange">₹{totals.totalAmount}</span>
                  </div>
                </div>

                <button type="submit" disabled={reserving} className="btn-primary w-full h-12">
                  {reserving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : user ? (
                    `Reserve ${seatCount} Seat${seatCount > 1 ? 's' : ''}`
                  ) : (
                    'Sign In to Reserve'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
