'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/services/firestore-client';
import { formatRelativeTime } from '@/lib/utils';
import { AppNotification } from '@/types';

function NotificationsContent() {
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const list = await getUserNotifications(user.uid).catch(() => []);
    setItems(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-heading font-extrabold text-brand-navy dark:text-white">
          Notifications
        </h1>
        {items.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={async () => {
              if (!user) return;
              await markAllNotificationsRead(user.uid);
              load();
            }}
            className="btn-secondary text-xs py-2 px-3"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-brand-orange" /></div>
      ) : items.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-ink-secondary mx-auto opacity-50" />
          <p className="text-sm text-ink-secondary">You&apos;re all caught up. No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.notificationId}
              onClick={async () => {
                if (!n.isRead) {
                  await markNotificationRead(n.notificationId);
                  setItems((prev) =>
                    prev.map((x) => (x.notificationId === n.notificationId ? { ...x, isRead: true } : x))
                  );
                }
              }}
              className={`card-surface p-4 cursor-pointer transition-colors ${!n.isRead ? 'border-brand-orange/50 bg-brand-orange-tint/25 dark:bg-brand-orange/10' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-brand-navy dark:text-white">{n.title}</p>
                  <p className="text-xs text-ink-secondary">{n.message}</p>
                  {n.link && (
                    <Link href={n.link} className="inline-block text-xs font-semibold text-brand-orange hover:underline pt-1">
                      Open →
                    </Link>
                  )}
                </div>
                <span className="text-[11px] text-ink-secondary whitespace-nowrap">
                  {formatRelativeTime(n.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <ProtectedRoute>
      <NotificationsContent />
    </ProtectedRoute>
  );
}
