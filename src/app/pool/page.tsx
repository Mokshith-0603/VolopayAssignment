'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, SlidersHorizontal, Loader2, PlusCircle, Compass } from 'lucide-react';
import { LocationInput } from '@/components/LocationInput';
import { RideCard } from '@/components/RideCard';
import { searchPublishedPoolRides } from '@/lib/services/firestore-client';
import { Ride, VehicleType } from '@/types';

function PoolSearchContent() {
  const params = useSearchParams();
  const [pickup, setPickup] = useState(params.get('pickup') || '');
  const [destination, setDestination] = useState(params.get('destination') || '');
  const [date, setDate] = useState(params.get('date') || '');
  const [seats, setSeats] = useState(Number(params.get('passengers') || 1));
  const [vehicleType, setVehicleType] = useState<VehicleType | 'ALL'>('ALL');
  const [maxPrice, setMaxPrice] = useState('');

  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const results = await searchPublishedPoolRides({
        pickup,
        destination,
        departureDate: date,
        seats,
        vehicleType,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
      });
      setRides(results);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load rides.');
    } finally {
      setLoading(false);
    }
  }, [pickup, destination, date, seats, vehicleType, maxPrice]);

  useEffect(() => {
    runSearch();
  }, [runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const clearFilters = () => {
    setPickup('');
    setDestination('');
    setDate('');
    setSeats(1);
    setVehicleType('ALL');
    setMaxPrice('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
            Find a Shared Ride
          </h1>
          <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
            Browse real published journeys across India — Bengaluru, Hyderabad, Mumbai, Delhi NCR,
            Chennai, Pune &amp; more. Proximity matching radius: 3 km.
          </p>
        </div>
        <Link href="/offer" className="btn-primary shrink-0">
          <PlusCircle className="w-4 h-4" />
          Offer Empty Seats
        </Link>
      </div>

      {/* Filter bar */}
      <form onSubmit={handleSubmit} className="card-surface p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <LocationInput
            label="Pickup"
            placeholder="Any pickup"
            value={pickup}
            onChange={setPickup}
            dotColor="orange"
          />
          <LocationInput
            label="Destination"
            placeholder="Any destination"
            value={destination}
            onChange={setDestination}
            dotColor="navy"
          />
          <div>
            <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
              Departure Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted mb-1.5">
              Seats Needed
            </label>
            <select
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
              className="input-field"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'seat' : 'seats'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-surface-border dark:border-brand-dark-border">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
          </span>
          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as VehicleType | 'ALL')}
            className="h-9 px-3 rounded-lg border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-elevated text-xs font-medium"
          >
            <option value="ALL">All vehicles</option>
            <option value="MINI">Mini</option>
            <option value="SEDAN">Sedan</option>
            <option value="SUV">SUV</option>
            <option value="AUTO">Auto</option>
            <option value="BIKE">Bike</option>
          </select>
          <input
            type="number"
            min={0}
            placeholder="Max ₹ / seat"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="h-9 w-32 px-3 rounded-lg border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-elevated text-xs"
          />
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={clearFilters} className="btn-secondary h-9 px-3 text-xs">
              Clear
            </button>
            <button type="submit" className="btn-primary h-9 px-4 text-xs">
              <Search className="w-3.5 h-3.5" /> Search
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
          <p className="text-sm text-ink-secondary">Searching live shared rides...</p>
        </div>
      ) : rides.length === 0 ? (
        <div className="card-surface p-12 text-center space-y-3">
          <Compass className="w-10 h-10 text-brand-orange mx-auto opacity-80" />
          <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
            No matching shared rides found
          </h2>
          <p className="text-sm text-ink-secondary dark:text-ink-dark-muted max-w-md mx-auto">
            Try clearing the date or location filters, or be the first to offer a ride on this route!
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={clearFilters} className="btn-secondary">
              Show All Rides
            </button>
            <Link href="/offer" className="btn-primary">
              Offer a Ride
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-ink-secondary dark:text-ink-dark-muted">
            Showing {rides.length} published ride{rides.length === 1 ? '' : 's'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rides.map((r) => (
              <RideCard key={r.rideId} ride={r} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PoolPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>}>
      <PoolSearchContent />
    </Suspense>
  );
}
