'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Save, Send, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LocationInput } from '@/components/LocationInput';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  deleteRideDraft,
  getDraftById,
  publishDraftToRide,
  updateRideDraft,
} from '@/lib/services/firestore-client';
import { RideDraft, VehicleType } from '@/types';

function DraftEditorContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, profile } = useAuth();

  const [draft, setDraft] = useState<RideDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  // Editable fields
  const [pickupLocation, setPickupLocation] = useState('');
  const [destinationLocation, setDestinationLocation] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('MINI');
  const [availableSeats, setAvailableSeats] = useState(2);
  const [pricePerSeat, setPricePerSeat] = useState(120);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!params?.id) return;
    getDraftById(params.id)
      .then((d) => {
        if (d) {
          setDraft(d);
          setPickupLocation(d.pickupLocation);
          setDestinationLocation(d.destinationLocation);
          setMeetingPoint(d.meetingPoint || '');
          setDepartureDate(d.departureDate);
          setDepartureTime(d.departureTime);
          setVehicleType(d.vehicleType);
          setAvailableSeats(d.availableSeats);
          setPricePerSeat(d.pricePerSeat);
          setDescription(d.description || '');
        }
      })
      .catch(() => setError('Unable to load draft.'))
      .finally(() => setLoading(false));
  }, [params?.id]);

  const handleSave = async () => {
    if (!user || !draft) return;
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const updated = await updateRideDraft(
        draft.draftId,
        user.uid,
        {
          pickupLocation,
          destinationLocation,
          meetingPoint,
          departureDate,
          departureTime,
          vehicleType,
          availableSeats,
          pricePerSeat,
          description,
        },
        draft.version
      );
      setDraft(updated);
      setSavedMsg('Changes saved to Firebase Firestore.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!user || !draft) return;
    setPublishing(true);
    setError('');
    try {
      // Save latest edits first
      await updateRideDraft(
        draft.draftId,
        user.uid,
        {
          pickupLocation,
          destinationLocation,
          meetingPoint,
          departureDate,
          departureTime,
          vehicleType,
          availableSeats,
          pricePerSeat,
          description,
        },
        draft.version
      );
      const ride = await publishDraftToRide(
        draft.draftId,
        user.uid,
        profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Host'
      );
      router.push(`/pool/${ride.rideId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to publish draft.');
      setPublishing(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !draft) return;
    if (!window.confirm('Delete this draft?')) return;
    await deleteRideDraft(draft.draftId, user.uid);
    router.push('/my-rides/drafts');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-brand-orange" />
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-heading font-bold">Draft not found</h1>
        <p className="text-sm text-ink-secondary">This draft may have been deleted or belongs to another account.</p>
        <Link href="/my-rides/drafts" className="btn-primary">Back to Drafts</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      <Link
        href="/my-rides/drafts"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-orange"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Drafts
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={draft.source} />
            <StatusBadge status={draft.status} />
            <span className="text-xs font-mono text-ink-secondary">v{draft.version}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
            Review &amp; Edit Draft
          </h1>
          <p className="text-xs text-ink-secondary mt-1">
            {draft.source === 'CLAUDE_MCP'
              ? 'Prepared by Claude via MCP and stored in Firestore. Edit any detail before publishing.'
              : 'Private unpublished draft. Edit and publish when ready.'}
          </p>
        </div>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="card-surface p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <LocationInput label="Pickup location" value={pickupLocation} onChange={setPickupLocation} dotColor="orange" />
          <LocationInput label="Destination" value={destinationLocation} onChange={setDestinationLocation} dotColor="navy" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Meeting point</label>
          <input type="text" value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} className="input-field" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Date</label>
            <input type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Time (IST)</label>
            <input type="time" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Vehicle</label>
            <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value as VehicleType)} className="input-field">
              <option value="BIKE">Bike</option>
              <option value="AUTO">Auto</option>
              <option value="MINI">Mini</option>
              <option value="SEDAN">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Seats</label>
            <input type="number" min={1} max={8} value={availableSeats} onChange={(e) => setAvailableSeats(Number(e.target.value))} className="input-field" />
          </div>
        </div>

        <div className="max-w-xs">
          <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Price per seat (₹ INR)</label>
          <input type="number" min={0} value={pricePerSeat} onChange={(e) => setPricePerSeat(Number(e.target.value))} className="input-field" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink-secondary mb-1.5">Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-surface-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-elevated text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-surface-border dark:border-brand-dark-border">
          <button type="button" disabled={saving || publishing} onClick={handleSave} className="btn-secondary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
          <button type="button" disabled={saving || publishing} onClick={handlePublish} className="btn-primary">
            {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Publish to Marketplace
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="ml-auto p-2.5 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            title="Delete draft"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DraftDetailPage() {
  return (
    <ProtectedRoute>
      <DraftEditorContent />
    </ProtectedRoute>
  );
}
