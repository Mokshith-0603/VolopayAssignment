'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ArrowRight,
  Car,
  Compass,
  Plug,
  PlusCircle,
  FileEdit,
  Loader2,
  MapPin,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LocationInput } from '@/components/LocationInput';
import { RideCard } from '@/components/RideCard';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  getUserBookings,
  getUserDrafts,
  searchPublishedPoolRides,
} from '@/lib/services/firestore-client';
import { QUICK_DESTINATIONS } from '@/lib/locations';
import {
  addDaysIST,
  formatISTDate,
  formatTime12h,
  getGreetingIST,
  todayIST,
} from '@/lib/utils';
import { Booking, Ride, RideDraft } from '@/types';

function DashboardContent() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [mode, setMode] = useState<'SHARED' | 'PRIVATE'>('SHARED');
  const [pickup, setPickup] = useState('Koramangala, Bengaluru');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(todayIST());
  const [time, setTime] = useState('17:00');

  const [rides, setRides] = useState<Ride[]>([]);
  const [drafts, setDrafts] = useState<RideDraft[]>([]);
  const [upcomingBooking, setUpcomingBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      searchPublishedPoolRides().catch(() => []),
      getUserDrafts(user.uid).catch(() => []),
      getUserBookings(user.uid).catch(() => []),
    ]).then(([r, d, b]) => {
      if (!active) return;
      setRides(r.slice(0, 4));
      setDrafts(d.slice(0, 3));
      const next = b.find((bk) => bk.status === 'CONFIRMED' || bk.status === 'PENDING') || null;
      setUpcomingBooking(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleGo = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams({ pickup, destination, date, time }).toString();
    router.push(mode === 'PRIVATE' ? `/book?${qs}` : `/pool?${qs}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Greeting header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-orange">{getGreetingIST()}</p>
          <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white mt-0.5">
            Where are you heading today, {profile?.fullName?.split(' ')[0] || 'there'}?
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/offer" className="btn-secondary">
            <PlusCircle className="w-4 h-4 text-brand-orange" />
            Offer a Ride
          </Link>
          <Link href="/connect-claude" className="btn-primary">
            <Plug className="w-4 h-4" />
            Connect Claude
          </Link>
        </div>
      </div>

      {/* Main mode selector + route card */}
      <div className="card-surface p-5 sm:p-7 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('PRIVATE')}
            className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
              mode === 'PRIVATE'
                ? 'border-brand-orange bg-brand-orange-tint/60 dark:bg-brand-orange/15'
                : 'border-surface-border dark:border-brand-dark-border hover:border-brand-orange/40'
            }`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${mode === 'PRIVATE' ? 'bg-brand-orange text-white' : 'bg-gray-100 dark:bg-brand-dark-elevated text-ink-secondary'}`}>
              <Car className="w-5 h-5" />
            </div>
            <div>
              <p className="font-heading font-bold text-brand-navy dark:text-white">Book a Private Ride</p>
              <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">Bike, Auto, Mini, Sedan or SUV</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('SHARED')}
            className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
              mode === 'SHARED'
                ? 'border-brand-orange bg-brand-orange-tint/60 dark:bg-brand-orange/15'
                : 'border-surface-border dark:border-brand-dark-border hover:border-brand-orange/40'
            }`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${mode === 'SHARED' ? 'bg-brand-orange text-white' : 'bg-gray-100 dark:bg-brand-dark-elevated text-ink-secondary'}`}>
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <p className="font-heading font-bold text-brand-navy dark:text-white">Find a Shared Ride</p>
              <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">Pool seats &amp; split travel costs</p>
            </div>
          </button>
        </div>

        <form onSubmit={handleGo} className="space-y-4">
          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-3">
            <LocationInput
              label="Pickup location"
              value={pickup}
              onChange={setPickup}
              dotColor="orange"
              showCurrentLocation
              required
            />
            <LocationInput
              label="Destination"
              value={destination}
              onChange={setDestination}
              placeholder="BLR Airport, Majestic, Indiranagar, Mumbai..."
              dotColor="navy"
              required
            />
            <button
              type="button"
              onClick={() => {
                setPickup(destination);
                setDestination(pickup);
              }}
              aria-label="Swap locations"
              className="hidden md:flex items-center justify-center w-8 h-8 rounded-full border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card text-ink-secondary hover:text-brand-orange absolute left-1/2 -translate-x-1/2 top-[34px] z-10 shadow-soft"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-secondary mr-1">Quick:</span>
            {QUICK_DESTINATIONS.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setDestination(q.query)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-surface-page dark:bg-brand-dark-elevated border border-surface-border dark:border-brand-dark-border hover:border-brand-orange text-brand-navy dark:text-white transition-colors"
              >
                <MapPin className="w-3 h-3 text-brand-orange" />
                {q.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <div className="col-span-2 sm:col-span-1 flex gap-1.5">
              <button
                type="button"
                onClick={() => setDate(todayIST())}
                className={`flex-1 h-11 rounded-xl text-xs font-semibold border ${date === todayIST() ? 'border-brand-orange bg-brand-orange-tint text-brand-orange-deep dark:bg-brand-orange/15' : 'border-surface-border dark:border-brand-dark-border text-ink-secondary'}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDate(addDaysIST(1))}
                className={`flex-1 h-11 rounded-xl text-xs font-semibold border ${date === addDaysIST(1) ? 'border-brand-orange bg-brand-orange-tint text-brand-orange-deep dark:bg-brand-orange/15' : 'border-surface-border dark:border-brand-dark-border text-ink-secondary'}`}
              >
                Tomorrow
              </button>
            </div>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input-field" />
            <button type="submit" className="btn-primary h-11">
              {mode === 'PRIVATE' ? 'Get Fare Estimate' : 'Find Shared Rides'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Drafts & Upcoming Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-brand-orange" />
              Unpublished Drafts
            </h2>
            <Link href="/my-rides/drafts" className="text-xs font-semibold text-brand-orange hover:underline">
              View all
            </Link>
          </div>
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-brand-orange my-4" />
          ) : drafts.length === 0 ? (
            <p className="text-sm text-ink-secondary dark:text-ink-dark-muted py-3">
              No drafts yet. Create one in <Link href="/offer" className="text-brand-orange underline">Offer a Ride</Link> or ask Claude via MCP.
            </p>
          ) : (
            <div className="space-y-2.5">
              {drafts.map((d) => (
                <Link
                  key={d.draftId}
                  href={`/my-rides/drafts/${d.draftId}`}
                  className="block p-3.5 rounded-xl border border-surface-border dark:border-brand-dark-border hover:border-brand-orange transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-semibold text-brand-navy dark:text-white truncate">
                      {d.pickupLocation} → {d.destinationLocation}
                    </p>
                    <StatusBadge status={d.source} />
                  </div>
                  <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">
                    {formatISTDate(d.departureDate)} · {formatTime12h(d.departureTime)} · {d.availableSeats} seats · ₹{d.pricePerSeat}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
              Upcoming Ride
            </h2>
            <Link href="/my-rides" className="text-xs font-semibold text-brand-orange hover:underline">
              My Rides
            </Link>
          </div>
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-brand-orange my-4" />
          ) : upcomingBooking ? (
            <Link
              href={`/bookings/${upcomingBooking.bookingId}`}
              className="block p-4 rounded-xl bg-brand-orange-tint/40 dark:bg-brand-dark-elevated border border-brand-orange/25 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold text-brand-orange-deep dark:text-brand-orange-light">
                  {upcomingBooking.bookingReference}
                </span>
                <StatusBadge status={upcomingBooking.status} />
              </div>
              <p className="text-sm font-bold text-brand-navy dark:text-white">
                {upcomingBooking.pickupLocation} → {upcomingBooking.destinationLocation}
              </p>
              <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">
                {formatISTDate(upcomingBooking.departureDate)} · {formatTime12h(upcomingBooking.departureTime)} · {upcomingBooking.bookingType} · ₹{upcomingBooking.totalAmount}
              </p>
            </Link>
          ) : (
            <p className="text-sm text-ink-secondary dark:text-ink-dark-muted py-3">
              You have no upcoming rides booked yet.
            </p>
          )}
        </div>
      </div>

      {/* Available Shared Rides */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-heading font-bold text-brand-navy dark:text-white">
            Available Shared Rides
          </h2>
          <Link href="/pool" className="text-sm font-semibold text-brand-orange hover:underline inline-flex items-center gap-1">
            Browse all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
          </div>
        ) : rides.length === 0 ? (
          <div className="card-surface p-8 text-center space-y-2">
            <p className="font-semibold text-brand-navy dark:text-white">No published rides yet</p>
            <p className="text-sm text-ink-secondary dark:text-ink-dark-muted">
              Publish a shared ride or run the seed script to populate sample rides.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rides.map((r) => (
              <RideCard key={r.rideId} ride={r} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
