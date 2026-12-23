'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Loader2, Users, PlusCircle, Ban } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { MyRidesTabs } from '@/components/MyRidesTabs';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { getHostedRides, getRideBookings, updateHostedRide } from '@/lib/services/firestore-client';
import { formatINR, formatISTDate, formatTime12h } from '@/lib/utils';
import { Booking, Ride } from '@/types';

function HostingContent() {
  const { user } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [passengersMap, setPassengersMap] = useState<Record<string, Booking[]>>({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const list = await getHostedRides(user.uid).catch(() => []);
    setRides(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const togglePassengers = async (rideId: string) => {
    if (passengersMap[rideId]) {
      setPassengersMap((prev) => {
        const next = { ...prev };
        delete next[rideId];
        return next;
      });
      return;
    }
    const list = await getRideBookings(rideId).catch(() => []);
    setPassengersMap((prev) => ({ ...prev, [rideId]: list }));
  };

  const handleCancelRide = async (ride: Ride) => {
    if (!user) return;
    if (!window.confirm('Cancel this published ride?')) return;
    await updateHostedRide(ride.rideId, user.uid, { status: 'CANCELLED' });
    load();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
            Hosted Rides
          </h1>
          <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
            Track live seat availability and passenger reservations on your published journeys.
          </p>
        </div>
        <Link href="/offer" className="btn-primary">
          <PlusCircle className="w-4 h-4" /> Offer New Ride
        </Link>
      </div>

      <MyRidesTabs />

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>
      ) : rides.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <p className="font-heading font-bold text-lg text-brand-navy dark:text-white">No hosted rides yet</p>
          <Link href="/offer" className="btn-primary">Publish Your First Ride</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {rides.map((r) => (
            <div key={r.rideId} className="card-surface p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={r.status} />
                    {r.source === 'CLAUDE_MCP' && <StatusBadge status="CLAUDE_MCP" />}
                  </div>
                  <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
                    {r.pickupLocation} → {r.destinationLocation}
                  </h2>
                  <div className="flex flex-wrap gap-4 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-brand-orange" /> {formatISTDate(r.departureDate)}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-brand-orange" /> {formatTime12h(r.departureTime)} IST</span>
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 text-emerald-600" /> <strong>{r.availableSeats}</strong> / {r.totalSeats} seats left</span>
                    <span className="font-semibold text-brand-orange">{formatINR(r.pricePerSeat)} / seat</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => togglePassengers(r.rideId)} className="btn-secondary text-xs py-2 px-3">
                    {passengersMap[r.rideId] ? 'Hide Passengers' : 'View Passengers'}
                  </button>
                  <Link href={`/pool/${r.rideId}`} className="btn-secondary text-xs py-2 px-3">
                    Public View
                  </Link>
                  {r.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => handleCancelRide(r)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
                    >
                      <Ban className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>

              {passengersMap[r.rideId] && (
                <div className="pt-3 border-t border-surface-border dark:border-brand-dark-border">
                  {passengersMap[r.rideId].length === 0 ? (
                    <p className="text-xs text-ink-secondary">No reservations yet on this ride.</p>
                  ) : (
                    <div className="space-y-2">
                      {passengersMap[r.rideId].map((b) => (
                        <div key={b.bookingId} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-surface-page dark:bg-brand-dark-elevated">
                          <div>
                            <span className="font-semibold text-brand-navy dark:text-white">{b.passengerName}</span>
                            <span className="text-ink-secondary ml-2">{b.passengerEmail}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span>{b.seatCount} seat{b.seatCount > 1 ? 's' : ''}</span>
                            <StatusBadge status={b.status} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HostingPage() {
  return (
    <ProtectedRoute>
      <HostingContent />
    </ProtectedRoute>
  );
}
