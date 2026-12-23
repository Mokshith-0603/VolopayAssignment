'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  ArrowLeftRight,
  Bike,
  Car,
  CheckCircle2,
  Loader2,
  Navigation,
  Users,
} from 'lucide-react';
import { LocationInput } from '@/components/LocationInput';
import { useAuth } from '@/context/AuthContext';
import { fetchRoadRoute, resolveLocationCoordinates } from '@/lib/locations';
import { calculateAllPrivateFares } from '@/lib/pricing';
import { createPrivateRideRequest } from '@/lib/services/firestore-client';
import { todayIST } from '@/lib/utils';
import { Coordinates, FareBreakdown, VehicleType } from '@/types';

const RouteMap = dynamic(() => import('@/components/RouteMap'), { ssr: false });

function BookPrivateContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, profile } = useAuth();

  const [pickup, setPickup] = useState(params.get('pickup') || 'Koramangala, Bengaluru');
  const [destination, setDestination] = useState(params.get('destination') || 'Kempegowda International Airport (BLR)');
  const [date, setDate] = useState(params.get('date') || todayIST());
  const [time, setTime] = useState(params.get('time') || '17:00');
  const [passengers, setPassengers] = useState(Number(params.get('passengers') || 1));

  const [pickupCoords, setPickupCoords] = useState<Coordinates | null>(null);
  const [destCoords, setDestCoords] = useState<Coordinates | null>(null);
  const [geometry, setGeometry] = useState<[number, number][]>([]);
  const [distanceKm, setDistanceKm] = useState<number>(0);
  const [durationMinutes, setDurationMinutes] = useState<number>(0);
  const [distanceSource, setDistanceSource] = useState<'OSRM_ROAD' | 'ESTIMATED_ROAD'>('ESTIMATED_ROAD');
  const [routing, setRouting] = useState(false);

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('MINI');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const computeRoute = async () => {
    if (!pickup.trim() || !destination.trim()) return;
    if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError('Pickup and destination cannot be identical.');
      return;
    }
    setError('');
    const pC = resolveLocationCoordinates(pickup);
    const dC = resolveLocationCoordinates(destination);
    setPickupCoords(pC);
    setDestCoords(dC);
    if (!pC || !dC) return;

    setRouting(true);
    const route = await fetchRoadRoute(pC, dC);
    setDistanceKm(route.distanceKm);
    setDurationMinutes(route.durationMinutes);
    setGeometry(route.geometry);
    setDistanceSource(route.source);
    setRouting(false);
  };

  useEffect(() => {
    computeRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup, destination]);

  const fares: FareBreakdown[] =
    distanceKm > 0
      ? calculateAllPrivateFares(distanceKm, durationMinutes, passengers, distanceSource)
      : [];

  const activeFare = fares.find((f) => f.vehicleType === selectedVehicle) || fares[0] || null;

  const handleRequest = async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent('/book')}`);
      return;
    }
    if (!activeFare) {
      setError('Please select valid pickup and destination locations first.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const booking = await createPrivateRideRequest({
        userId: user.uid,
        passengerName: profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Passenger',
        passengerEmail: user.email || '',
        vehicleType: activeFare.vehicleType,
        pickupLocation: pickup,
        destinationLocation: destination,
        departureDate: date,
        departureTime: time,
        seatCount: passengers,
        baseAmountPaise: activeFare.baseFarePaise + activeFare.distanceChargePaise + activeFare.timeChargePaise,
        platformFeePaise: activeFare.platformFeePaise,
        totalAmountPaise: activeFare.totalPaise,
        distanceKm: activeFare.distanceKm,
        durationMinutes: activeFare.durationMinutes,
        notes,
      });
      router.push(`/bookings/${booking.bookingId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
          Book a Private Ride
        </h1>
        <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
          Select a vehicle category, inspect deterministic demonstration fare estimates, and submit a
          persistent booking request.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-5">
          {/* Journey details */}
          <div className="card-surface p-5 space-y-4">
            <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
              1. Journey Details
            </h2>
            <div className="relative space-y-3">
              <LocationInput
                label="Pickup"
                value={pickup}
                onChange={setPickup}
                dotColor="orange"
                showCurrentLocation
              />
              <LocationInput
                label="Destination"
                value={destination}
                onChange={setDestination}
                dotColor="navy"
              />
              <button
                type="button"
                onClick={() => {
                  setPickup(destination);
                  setDestination(pickup);
                }}
                aria-label="Swap locations"
                className="w-8 h-8 rounded-full border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card text-ink-secondary hover:text-brand-orange flex items-center justify-center shadow-soft absolute right-3 top-[62px]"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 rotate-90" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Time</label>
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Passengers</label>
                <select value={passengers} onChange={(e) => setPassengers(Number(e.target.value))} className="input-field">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Route Map */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand-navy dark:text-white">
                <Navigation className="w-3.5 h-3.5 text-brand-orange" />
                {routing
                  ? 'Calculating road route...'
                  : distanceKm > 0
                  ? `${distanceKm} km · ~${durationMinutes} min`
                  : 'Select locations'}
              </span>
              <span className="text-[11px]">
                {distanceSource === 'OSRM_ROAD' ? 'Road route (OSRM)' : 'Estimated road distance'}
              </span>
            </div>
            <RouteMap
              pickup={pickupCoords}
              destination={destCoords}
              pickupLabel={pickup}
              destinationLabel={destination}
              geometry={geometry}
              height="270px"
            />
          </div>
        </div>

        {/* Vehicle Selection & Fare Breakdown */}
        <div className="lg:col-span-6 space-y-5">
          <div className="card-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
                2. Select Vehicle
              </h2>
              <span className="text-[11px] font-medium text-ink-secondary">Demo pricing (INR)</span>
            </div>

            {fares.length === 0 ? (
              <p className="text-sm text-ink-secondary py-6 text-center">
                Enter pickup and destination to see vehicle estimates.
              </p>
            ) : (
              <div className="space-y-2.5">
                {fares.map((fare) => {
                  const selected = activeFare?.vehicleType === fare.vehicleType;
                  return (
                    <button
                      key={fare.vehicleType}
                      type="button"
                      onClick={() => setSelectedVehicle(fare.vehicleType)}
                      className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${
                        selected
                          ? 'border-brand-orange bg-brand-orange-tint/60 dark:bg-brand-orange/15'
                          : 'border-surface-border dark:border-brand-dark-border hover:border-brand-orange/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selected ? 'bg-brand-orange text-white' : 'bg-gray-100 dark:bg-brand-dark-elevated text-ink-secondary'}`}>
                          {fare.vehicleType === 'BIKE' ? <Bike className="w-5 h-5" /> : <Car className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-heading font-bold text-sm text-brand-navy dark:text-white flex items-center gap-2">
                            {fare.label}
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-normal text-ink-secondary">
                              <Users className="w-3 h-3" /> up to {fare.capacity}
                            </span>
                          </p>
                          <p className="text-xs text-ink-secondary dark:text-ink-dark-muted">
                            ~{fare.durationMinutes} min · {fare.distanceKm} km
                          </p>
                        </div>
                      </div>
                      <p className="text-lg font-heading font-extrabold text-brand-navy dark:text-white">
                        ₹{fare.total}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeFare && (
            <div className="card-surface p-5 space-y-4">
              <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
                3. Fare Breakdown &amp; Submit
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Base fare ({activeFare.label})</span>
                  <span>₹{activeFare.baseFare.toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Distance charge ({activeFare.distanceKm} km)</span>
                  <span>₹{Math.round(activeFare.distanceCharge)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Time charge (~{activeFare.durationMinutes} min)</span>
                  <span>₹{Math.round(activeFare.timeCharge)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Platform fee (8% demo assumption)</span>
                  <span>₹{Math.round(activeFare.platformFee)}</span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-surface-border dark:border-brand-dark-border text-base font-heading font-extrabold">
                  <span className="text-brand-navy dark:text-white">Estimated Total</span>
                  <span className="text-brand-orange">₹{activeFare.total}</span>
                </div>
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pickup note for driver (optional)"
                className="input-field"
              />

              <button
                type="button"
                disabled={submitting}
                onClick={handleRequest}
                className="btn-primary w-full h-12"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    {user ? 'Request Private Ride' : 'Sign In to Request Ride'}
                  </>
                )}
              </button>
              <p className="text-[11px] text-ink-secondary text-center">
                Creates a persistent <strong>PENDING</strong> booking request in Firestore. No driver is
                claimed as accepted until a provider actually accepts it.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>}>
      <BookPrivateContent />
    </Suspense>
  );
}
