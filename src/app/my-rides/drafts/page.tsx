'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  Edit3,
  Loader2,
  Send,
  Trash2,
  Plug,
  PlusCircle,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { MyRidesTabs } from '@/components/MyRidesTabs';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  deleteRideDraft,
  getUserDrafts,
  publishDraftToRide,
} from '@/lib/services/firestore-client';
import { formatINR, formatISTDate, formatRelativeTime, formatTime12h } from '@/lib/utils';
import { RideDraft } from '@/types';
import { useRouter } from 'next/navigation';

function DraftsContent() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [drafts, setDrafts] = useState<RideDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await getUserDrafts(user.uid);
      setDrafts(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load drafts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handlePublish = async (draft: RideDraft) => {
    if (!user) return;
    setBusyId(draft.draftId);
    setError('');
    try {
      const ride = await publishDraftToRide(
        draft.draftId,
        user.uid,
        profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Host'
      );
      router.push(`/pool/${ride.rideId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to publish draft.');
      setBusyId(null);
    }
  };

  const handleDelete = async (draftId: string) => {
    if (!user) return;
    if (!window.confirm('Delete this draft permanently?')) return;
    setBusyId(draftId);
    try {
      await deleteRideDraft(draftId, user.uid);
      setDrafts((prev) => prev.filter((d) => d.draftId !== draftId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete draft.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
            Ride Drafts
          </h1>
          <p className="text-sm text-ink-secondary dark:text-ink-dark-muted mt-1">
            Review, edit, and publish private drafts created on the website or via Claude MCP.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/connect-claude" className="btn-secondary">
            <Plug className="w-4 h-4 text-brand-orange" /> Connect Claude
          </Link>
          <Link href="/offer" className="btn-primary">
            <PlusCircle className="w-4 h-4" /> New Draft
          </Link>
        </div>
      </div>

      <MyRidesTabs />

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>
      ) : drafts.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <p className="font-heading font-bold text-lg text-brand-navy dark:text-white">No unpublished drafts</p>
          <p className="text-sm text-ink-secondary max-w-md mx-auto">
            Ask Claude to create a shared ride draft via MCP, or save a draft from the Offer a Ride page.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link href="/offer" className="btn-primary">Offer a Ride</Link>
            <Link href="/connect-claude" className="btn-secondary">Setup Claude MCP</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {drafts.map((d) => (
            <div key={d.draftId} className="card-surface p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={d.source} />
                  <span className="text-[11px] text-ink-secondary">
                    Updated {formatRelativeTime(d.updatedAt)} · v{d.version}
                  </span>
                </div>

                <h2 className="text-lg font-heading font-bold text-brand-navy dark:text-white">
                  {d.pickupLocation} → {d.destinationLocation}
                </h2>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-brand-orange" /> {formatISTDate(d.departureDate)}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-brand-orange" /> {formatTime12h(d.departureTime)} IST</span>
                  <span>{d.vehicleType} · {d.availableSeats} seats</span>
                  <span className="font-bold text-brand-orange">{formatINR(d.pricePerSeat)}/seat</span>
                </div>

                {d.meetingPoint && (
                  <p className="text-xs text-ink-secondary">Meeting point: <strong>{d.meetingPoint}</strong></p>
                )}

                {d.description && (
                  <p className="text-xs text-ink-secondary line-clamp-2 italic bg-surface-page dark:bg-brand-dark-elevated p-2.5 rounded-lg">
                    &ldquo;{d.description}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-surface-border dark:border-brand-dark-border">
                <Link href={`/my-rides/drafts/${d.draftId}`} className="btn-secondary py-2 px-3 text-xs">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </Link>
                <button
                  type="button"
                  disabled={busyId === d.draftId}
                  onClick={() => handlePublish(d)}
                  className="btn-primary py-2 px-3 text-xs"
                >
                  {busyId === d.draftId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  Publish
                </button>
                <button
                  type="button"
                  disabled={busyId === d.draftId}
                  onClick={() => handleDelete(d.draftId)}
                  aria-label="Delete draft"
                  className="ml-auto p-2 rounded-lg text-ink-secondary hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DraftsPage() {
  return (
    <ProtectedRoute>
      <DraftsContent />
    </ProtectedRoute>
  );
}
