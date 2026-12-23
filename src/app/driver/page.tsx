'use client';

import React, { useEffect, useState } from 'react';
import { Car, Check, X, Loader2, Trash2, Plus } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  addVehicle,
  deleteVehicle,
  getPendingPrivateRequests,
  getUserVehicles,
  updatePrivateRequestStatus,
} from '@/lib/services/firestore-client';
import { formatISTDate, formatTime12h } from '@/lib/utils';
import { Booking, Vehicle, VehicleType } from '@/types';

function DriverContent() {
  const { user, profile } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [requests, setRequests] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const [vehicleType, setVehicleType] = useState<VehicleType>('MINI');
  const [vehicleModel, setVehicleModel] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [passengerCapacity, setPassengerCapacity] = useState(4);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const [v, r] = await Promise.all([
      getUserVehicles(user.uid).catch(() => []),
      getPendingPrivateRequests().catch(() => []),
    ]);
    setVehicles(v);
    setRequests(r);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !vehicleModel.trim() || !registrationNumber.trim()) return;
    setSaving(true);
    await addVehicle({
      ownerId: user.uid,
      vehicleType,
      vehicleModel,
      registrationNumber,
      passengerCapacity,
    });
    setVehicleModel('');
    setRegistrationNumber('');
    setSaving(false);
    load();
  };

  const handleDecision = async (bookingId: string, status: 'CONFIRMED' | 'CANCELLED') => {
    if (!user) return;
    if (status === 'CANCELLED') {
      setRequests((items) => items.filter((item) => item.bookingId !== bookingId));
      return;
    }
    await updatePrivateRequestStatus(
      bookingId,
      user.uid,
      profile?.fullName || user.displayName || 'Driver',
      status
    );
    load();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
          Driver &amp; Host Hub
        </h1>
        <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
          Register your vehicle and accept or decline real pending private ride requests.
        </p>
      </div>

      {/* Pending private ride requests */}
      <section className="space-y-3">
        <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
          Pending Private Ride Requests
        </h2>
        {loading ? (
          <Loader2 className="w-6 h-6 animate-spin text-brand-orange" />
        ) : requests.length === 0 ? (
          <div className="card-surface p-8 text-center text-sm text-ink-secondary">
            No pending private ride requests right now.
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.bookingId} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-brand-orange">{r.bookingReference}</span>
                    <StatusBadge status={r.status} />
                    <span className="text-xs text-ink-secondary">{r.vehicleType} · {r.seatCount} passenger(s)</span>
                  </div>
                  <p className="font-bold text-brand-navy dark:text-white">
                    {r.pickupLocation} → {r.destinationLocation}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    {formatISTDate(r.departureDate)} · {formatTime12h(r.departureTime)} IST · Passenger: {r.passengerName} · Est. ₹{r.totalAmount}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDecision(r.bookingId, 'CONFIRMED')}
                    className="btn-primary py-2 px-3 text-xs"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(r.bookingId, 'CANCELLED')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
                  >
                    <X className="w-3.5 h-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Vehicles */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 card-surface p-5 space-y-4">
          <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-orange" /> Add Vehicle
          </h2>
          <form onSubmit={handleAddVehicle} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Category</label>
              <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value as VehicleType)} className="input-field">
                <option value="BIKE">Bike</option>
                <option value="AUTO">Auto</option>
                <option value="MINI">Mini</option>
                <option value="SEDAN">Sedan</option>
                <option value="SUV">SUV</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-secondary mb-1">Model</label>
              <input
                type="text"
                required
                placeholder="e.g. Maruti Swift Dzire"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Reg. Number</label>
                <input
                  type="text"
                  required
                  placeholder="AP39 AB 1234"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1">Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={passengerCapacity}
                  onChange={(e) => setPassengerCapacity(Number(e.target.value))}
                  className="input-field"
                />
              </div>
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Register Vehicle'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
            Registered Vehicles
          </h2>
          {vehicles.length === 0 ? (
            <div className="card-surface p-6 text-sm text-ink-secondary">
              No vehicles registered yet.
            </div>
          ) : (
            vehicles.map((v) => (
              <div key={v.vehicleId} className="card-surface p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-orange-tint dark:bg-brand-orange/15 text-brand-orange flex items-center justify-center">
                    <Car className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-brand-navy dark:text-white">{v.vehicleModel}</p>
                    <p className="text-xs text-ink-secondary">
                      {v.vehicleType} · {v.registrationNumber} · {v.passengerCapacity} passengers
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteVehicle(v.vehicleId);
                    load();
                  }}
                  className="p-2 rounded-lg text-ink-secondary hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default function DriverPage() {
  return (
    <ProtectedRoute>
      <DriverContent />
    </ProtectedRoute>
  );
}
