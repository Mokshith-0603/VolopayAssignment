'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, AlertCircle, CheckCircle2, Eye, Send, Save } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LocationInput } from '@/components/LocationInput';
import { createPublishedRide, createRideDraft } from '@/lib/services/firestore-client';
import { useAuth } from '@/context/AuthContext';
import { calculateSplitExpensePerSeat } from '@/lib/pricing';
import { todayIST } from '@/lib/utils';
import { PricingType, VehicleType } from '@/types';

function OfferFormContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, profile } = useAuth();

  const [pickupLocation, setPickupLocation] = useState(params.get('pickup') || 'Koramangala, Bengaluru');
  const [destinationLocation, setDestinationLocation] = useState(params.get('destination') || 'Kempegowda International Airport (BLR)');
  const [meetingPoint, setMeetingPoint] = useState('Sony World Signal');
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [departureDate, setDepartureDate] = useState(params.get('date') || todayIST());
  const [departureTime, setDepartureTime] = useState(params.get('time') || '17:00');
  const [vehicleType, setVehicleType] = useState<VehicleType>('MINI');
  const [availableSeats, setAvailableSeats] = useState(Number(params.get('passengers') || 3));
  const [pricingType, setPricingType] = useState<PricingType>('FIXED');
  const [pricePerSeat, setPricePerSeat] = useState(150);
  const [totalExpenses, setTotalExpenses] = useState(500);
  const [description, setDescription] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [submitting, setSubmitting] = useState<'draft' | 'publish' | null>(null);
  const [error, setError] = useState('');

  const effectivePrice =
    pricingType === 'FREE'
      ? 0
      : pricingType === 'SPLIT_EXPENSES'
      ? calculateSplitExpensePerSeat(totalExpenses, availableSeats)
      : pricePerSeat;

  const validate = () => {
    if (!pickupLocation.trim() || !destinationLocation.trim()) {
      setError('Pickup and destination locations are required.');
      return false;
    }
    if (pickupLocation.trim().toLowerCase() === destinationLocation.trim().toLowerCase()) {
      setError('Pickup and destination cannot be identical.');
      return false;
    }
    if (availableSeats < 1) {
      setError('Please offer at least 1 available seat.');
      return false;
    }
    setError('');
    return true;
  };

  const handleSaveDraft = async () => {
    if (!user || !validate()) return;
    setSubmitting('draft');
    try {
      const draft = await createRideDraft({
        userId: user.uid,
        source: 'WEBSITE',
        pickupLocation,
        destinationLocation,
        meetingPoint,
        pickupInstructions,
        departureDate,
        departureTime,
        vehicleType,
        availableSeats,
        pricingType,
        pricePerSeat: effectivePrice,
        totalExpenses: pricingType === 'SPLIT_EXPENSES' ? totalExpenses : undefined,
        description,
      });
      router.push(`/my-rides/drafts/${draft.draftId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSubmitting(null);
    }
  };

  const handlePublish = async () => {
    if (!user || !validate()) return;
    setSubmitting('publish');
    try {
      const ride = await createPublishedRide({
        hostId: user.uid,
        hostName: profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Host',
        pickupLocation,
        destinationLocation,
        meetingPoint,
        pickupInstructions,
        departureDate,
        departureTime,
        vehicleType,
        availableSeats,
        pricingType,
        pricePerSeat: effectivePrice,
        description,
        source: 'WEBSITE',
      });
      router.push(`/pool/${ride.rideId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to publish ride.');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
          Offer a Shared Ride
        </h1>
        <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
          Share your empty seats, split travel costs, and publish directly to the live marketplace.
          Save as a private draft anytime.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="card-surface p-6 sm:p-8 space-y-6">
        {/* Route */}
        <section className="space-y-4">
          <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
            1. Route &amp; Meeting Point
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <LocationInput
              label="Pickup location"
              value={pickupLocation}
              onChange={setPickupLocation}
              dotColor="orange"
              required
            />
            <LocationInput
              label="Destination"
              value={destinationLocation}
              onChange={setDestinationLocation}
              dotColor="navy"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                Meeting point
              </label>
              <input
                type="text"
                value={meetingPoint}
                onChange={(e) => setMeetingPoint(e.target.value)}
                placeholder="e.g. Sony World Signal / Metro Gate"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                Pickup instructions (optional)
              </label>
              <input
                type="text"
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                placeholder="e.g. Near the food court exit"
                className="input-field"
              />
            </div>
          </div>
        </section>

        {/* Schedule & Vehicle */}
        <section className="space-y-4 pt-5 border-t border-surface-border dark:border-brand-dark-border">
          <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
            2. Schedule &amp; Vehicle (IST)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Date</label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Time</label>
              <input
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Vehicle</label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="input-field"
              >
                <option value="BIKE">Bike</option>
                <option value="AUTO">Auto</option>
                <option value="MINI">Car (Mini)</option>
                <option value="SEDAN">Car (Sedan)</option>
                <option value="SUV">SUV</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Seats</label>
              <input
                type="number"
                min={1}
                max={8}
                value={availableSeats}
                onChange={(e) => setAvailableSeats(Number(e.target.value))}
                className="input-field"
              />
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="space-y-4 pt-5 border-t border-surface-border dark:border-brand-dark-border">
          <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
            3. Pricing (INR)
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'FREE', label: 'Free' },
                { id: 'FIXED', label: 'Fixed / Seat' },
                { id: 'SPLIT_EXPENSES', label: 'Split Expenses' },
              ] as { id: PricingType; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPricingType(opt.id)}
                className={`py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                  pricingType === opt.id
                    ? 'border-brand-orange bg-brand-orange-tint text-brand-orange-deep dark:bg-brand-orange/20 dark:text-brand-orange-light'
                    : 'border-surface-border dark:border-brand-dark-border text-ink-secondary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {pricingType === 'FIXED' && (
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                Price per seat (₹)
              </label>
              <input
                type="number"
                min={0}
                value={pricePerSeat}
                onChange={(e) => setPricePerSeat(Number(e.target.value))}
                className="input-field"
              />
            </div>
          )}

          {pricingType === 'SPLIT_EXPENSES' && (
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-48">
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Estimated trip cost (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalExpenses}
                  onChange={(e) => setTotalExpenses(Number(e.target.value))}
                  className="input-field"
                />
              </div>
              <p className="text-sm text-ink-secondary pb-2.5">
                Estimated contribution:{' '}
                <strong className="text-brand-orange">₹{effectivePrice} / passenger</strong>{' '}
                (split across {availableSeats + 1} people incl. driver)
              </p>
            </div>
          )}
        </section>

        {/* Description */}
        <section className="space-y-3 pt-5 border-t border-surface-border dark:border-brand-dark-border">
          <h2 className="text-sm font-heading font-bold uppercase tracking-wider text-brand-orange">
            4. Description
          </h2>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write a brief note about luggage, route, or pickup preference. (Tip: Claude can draft this externally via MCP — no AI is used on this site.)"
            className="w-full p-3.5 rounded-xl border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-elevated text-sm text-brand-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange"
          />
        </section>

        {showPreview && (
          <div className="p-4 rounded-xl bg-brand-orange-tint/50 dark:bg-brand-dark-elevated border border-brand-orange/30 space-y-1.5 text-sm">
            <p className="font-heading font-bold text-brand-navy dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-brand-orange" /> Listing Preview
            </p>
            <p className="font-semibold">{pickupLocation} → {destinationLocation}</p>
            <p className="text-xs text-ink-secondary">
              {departureDate} at {departureTime} IST · {vehicleType} · {availableSeats} seat(s) · ₹{effectivePrice}/seat
            </p>
            {description && <p className="text-xs text-ink-secondary italic">&ldquo;{description}&rdquo;</p>}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-surface-border dark:border-brand-dark-border">
          <button
            type="button"
            disabled={submitting !== null}
            onClick={handleSaveDraft}
            className="btn-secondary"
          >
            {submitting === 'draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="btn-secondary"
          >
            <Eye className="w-4 h-4" />
            {showPreview ? 'Hide Preview' : 'Preview'}
          </button>
          <button
            type="button"
            disabled={submitting !== null}
            onClick={handlePublish}
            className="btn-primary ml-auto"
          >
            {submitting === 'publish' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Publish Ride
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OfferPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>}>
        <OfferFormContent />
      </Suspense>
    </ProtectedRoute>
  );
}
