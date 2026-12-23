import {
  getAdminDb,
  getFirestoreRestBase,
  firestoreDocToJs,
  jsToFirestoreFields,
} from '@/lib/firebase/admin';
import { Booking, Ride, RideDraft, UserProfile } from '@/types';
import { matchesLocationQuery, resolveLocationCoordinates } from '@/lib/locations';

export interface McpAuthContext {
  userId: string;
  email: string;
  name: string;
  connectionId: string;
  scopes: string[];
  firebaseIdToken?: string;
}

const REST_BASE = getFirestoreRestBase();

async function restGetDoc<T>(path: string, idToken?: string): Promise<T | null> {
  const headers: Record<string, string> = {};
  if (idToken) headers.Authorization = `Bearer ${idToken}`;
  const res = await fetch(`${REST_BASE}/${path}`, { headers, cache: 'no-store' });
  if (!res.ok) return null;
  const data = await res.json();
  return firestoreDocToJs<T>(data);
}

async function restSetDoc(
  path: string,
  obj: Record<string, unknown>,
  idToken?: string
): Promise<boolean> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (idToken) headers.Authorization = `Bearer ${idToken}`;
  const res = await fetch(`${REST_BASE}/${path}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields: jsToFirestoreFields(obj) }),
  });
  return res.ok;
}

async function restQueryCollection<T>(
  collectionId: string,
  fieldPath: string,
  value: string,
  idToken?: string
): Promise<T[]> {
  const baseRoot = REST_BASE.replace(/\/documents$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (idToken) headers.Authorization = `Bearer ${idToken}`;
  const res = await fetch(`${baseRoot}/documents:runQuery`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: 'EQUAL',
            value: { stringValue: value },
          },
        },
      },
    }),
  });
  if (!res.ok) return [];
  const rows = (await res.json()) as { document?: { fields?: Record<string, Record<string, unknown>> } }[];
  return rows.filter((r) => r.document).map((r) => firestoreDocToJs<T>(r.document!));
}

export async function serverGetUserProfile(auth: McpAuthContext): Promise<UserProfile | null> {
  const db = getAdminDb();
  if (db) {
    const snap = await db.collection('users').doc(auth.userId).get();
    return snap.exists ? (snap.data() as UserProfile) : null;
  }
  return restGetDoc<UserProfile>(`users/${auth.userId}`, auth.firebaseIdToken);
}

export async function serverSearchPoolRides(params: {
  pickup?: string;
  destination?: string;
  departureDate?: string;
  seats?: number;
  maxPrice?: number;
}): Promise<Ride[]> {
  const db = getAdminDb();
  let rides: Ride[] = [];
  if (db) {
    const snap = await db.collection('rides').where('status', '==', 'PUBLISHED').get();
    rides = snap.docs.map((d) => d.data() as Ride).filter((r) => r.rideType === 'SHARED');
  } else {
    rides = (await restQueryCollection<Ride>('rides', 'status', 'PUBLISHED')).filter(
      (r) => r.rideType === 'SHARED'
    );
  }

  if (params.pickup?.trim()) {
    const pC = resolveLocationCoordinates(params.pickup);
    rides = rides.filter((r) =>
      matchesLocationQuery(r.pickupLocation, r.pickupCoordinates, params.pickup!, pC)
    );
  }
  if (params.destination?.trim()) {
    const dC = resolveLocationCoordinates(params.destination);
    rides = rides.filter((r) =>
      matchesLocationQuery(r.destinationLocation, r.destinationCoordinates, params.destination!, dC)
    );
  }
  if (params.departureDate?.trim()) {
    rides = rides.filter((r) => r.departureDate === params.departureDate);
  }
  if (params.seats && params.seats > 0) {
    rides = rides.filter((r) => r.availableSeats >= params.seats!);
  }
  if (typeof params.maxPrice === 'number' && params.maxPrice > 0) {
    rides = rides.filter((r) => r.pricePerSeat <= params.maxPrice!);
  }

  return rides.sort((a, b) =>
    `${a.departureDate}T${a.departureTime}`.localeCompare(`${b.departureDate}T${b.departureTime}`)
  );
}

export async function serverGetRideDetails(rideId: string, auth: McpAuthContext): Promise<Ride | null> {
  const db = getAdminDb();
  if (db) {
    const snap = await db.collection('rides').doc(rideId).get();
    return snap.exists ? (snap.data() as Ride) : null;
  }
  return restGetDoc<Ride>(`rides/${rideId}`, auth.firebaseIdToken);
}

export async function serverCreateDraft(
  draft: RideDraft,
  auth: McpAuthContext
): Promise<RideDraft> {
  const db = getAdminDb();
  if (db) {
    // Idempotency check if provided
    if (draft.idempotencyKey) {
      const existing = await db
        .collection('rideDrafts')
        .where('userId', '==', auth.userId)
        .where('idempotencyKey', '==', draft.idempotencyKey)
        .limit(1)
        .get();
      if (!existing.empty) {
        return existing.docs[0].data() as RideDraft;
      }
    }
    await db.collection('rideDrafts').doc(draft.draftId).set(draft);
    // Update connection lastUsedAt
    if (auth.connectionId) {
      db.collection('mcpConnections')
        .doc(auth.connectionId)
        .update({ lastUsedAt: new Date().toISOString() })
        .catch(() => {});
    }
    return draft;
  }

  const ok = await restSetDoc(
    `rideDrafts/${draft.draftId}`,
    draft as unknown as Record<string, unknown>,
    auth.firebaseIdToken
  );
  if (!ok) {
    throw new Error(
      'Unable to persist draft to Firestore. Configure FIREBASE_SERVICE_ACCOUNT_JSON on the server or provide a valid Firebase ID token.'
    );
  }
  return draft;
}

export async function serverListMyDrafts(auth: McpAuthContext): Promise<RideDraft[]> {
  const db = getAdminDb();
  if (db) {
    const snap = await db.collection('rideDrafts').where('userId', '==', auth.userId).get();
    return snap.docs
      .map((d) => d.data() as RideDraft)
      .filter((d) => d.status === 'DRAFT')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  const rows = await restQueryCollection<RideDraft>(
    'rideDrafts',
    'userId',
    auth.userId,
    auth.firebaseIdToken
  );
  return rows
    .filter((d) => d.status === 'DRAFT')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function serverUpdateDraft(
  draftId: string,
  updates: Partial<RideDraft>,
  expectedVersion: number | undefined,
  auth: McpAuthContext
): Promise<RideDraft> {
  const db = getAdminDb();
  if (db) {
    const ref = db.collection('rideDrafts').doc(draftId);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error('Draft not found.');
      const existing = snap.data() as RideDraft;
      if (existing.userId !== auth.userId) {
        throw new Error('Forbidden: You can only update your own drafts.');
      }
      if (typeof expectedVersion === 'number' && existing.version !== expectedVersion) {
        throw new Error(`Version conflict: draft is at v${existing.version}. Please re-read and retry.`);
      }
      const next: RideDraft = {
        ...existing,
        ...updates,
        version: existing.version + 1,
        updatedAt: new Date().toISOString(),
      };
      tx.set(ref, next);
      return next;
    });
  }

  const existing = await restGetDoc<RideDraft>(`rideDrafts/${draftId}`, auth.firebaseIdToken);
  if (!existing) throw new Error('Draft not found.');
  if (existing.userId !== auth.userId) {
    throw new Error('Forbidden: You can only update your own drafts.');
  }
  if (typeof expectedVersion === 'number' && existing.version !== expectedVersion) {
    throw new Error(`Version conflict: draft is at v${existing.version}.`);
  }
  const next: RideDraft = {
    ...existing,
    ...updates,
    version: existing.version + 1,
    updatedAt: new Date().toISOString(),
  };
  await restSetDoc(
    `rideDrafts/${draftId}`,
    next as unknown as Record<string, unknown>,
    auth.firebaseIdToken
  );
  return next;
}

export async function serverGetMyBookings(auth: McpAuthContext): Promise<Booking[]> {
  const db = getAdminDb();
  if (db) {
    const snap = await db.collection('bookings').where('userId', '==', auth.userId).get();
    return snap.docs
      .map((d) => d.data() as Booking)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const rows = await restQueryCollection<Booking>(
    'bookings',
    'userId',
    auth.userId,
    auth.firebaseIdToken
  );
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function serverGetMyHostedRides(auth: McpAuthContext): Promise<Ride[]> {
  const db = getAdminDb();
  if (db) {
    const snap = await db.collection('rides').where('hostId', '==', auth.userId).get();
    return snap.docs
      .map((d) => d.data() as Ride)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const rows = await restQueryCollection<Ride>('rides', 'hostId', auth.userId, auth.firebaseIdToken);
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
