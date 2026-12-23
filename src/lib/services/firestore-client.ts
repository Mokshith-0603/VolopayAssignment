import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  runTransaction,
  limit,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import {
  AppNotification,
  Booking,
  McpConnection,
  NotificationType,
  PricingType,
  Ride,
  RideDraft,
  UserProfile,
  Vehicle,
  VehicleType,
} from '@/types';
import { matchesLocationQuery, resolveLocationCoordinates } from '@/lib/locations';
import { calculateSharedBookingTotal, rupeesToPaise } from '@/lib/pricing';
import {
  generateBookingReference,
  generateId,
  isDepartureInPast,
} from '@/lib/utils';

// ---------- USERS ----------

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function upsertUserProfile(profile: UserProfile): Promise<void> {
  const ref = doc(db, 'users', profile.uid);
  await setDoc(
    ref,
    {
      ...profile,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function updateUserProfileFields(
  uid: string,
  updates: Partial<Pick<UserProfile, 'fullName' | 'phoneNumber' | 'accountType' | 'preferredVehicle' | 'profileImage'>>
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

// ---------- NOTIFICATIONS ----------

export async function createNotification(input: {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
}): Promise<void> {
  const id = generateId('ntf');
  const payload: AppNotification = {
    notificationId: id,
    userId: input.userId,
    title: input.title,
    message: input.message,
    type: input.type,
    isRead: false,
    link: input.link,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'notifications', id), payload);
}

export async function getUserNotifications(userId: string, maxItems = 30): Promise<AppNotification[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AppNotification);
  } catch {
    // Fallback if composite index is still building
    const q = query(collection(db, 'notifications'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AppNotification)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, maxItems);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const list = await getUserNotifications(userId, 50);
  await Promise.all(
    list.filter((n) => !n.isRead).map((n) => markNotificationRead(n.notificationId))
  );
}

// ---------- RIDES (PUBLIC SHARED MARKETPLACE) ----------

export interface SearchPoolRidesParams {
  pickup?: string;
  destination?: string;
  departureDate?: string;
  seats?: number;
  vehicleType?: VehicleType | 'ALL';
  maxPrice?: number;
  includeFull?: boolean;
}

export async function searchPublishedPoolRides(
  params: SearchPoolRidesParams = {}
): Promise<Ride[]> {
  // Query published rides (publicly readable)
  const q = query(collection(db, 'rides'), where('status', '==', 'PUBLISHED'));
  const snap = await getDocs(q);
  let rides = snap.docs
    .map((d) => d.data() as Ride)
    .filter((r) => r.rideType === 'SHARED');

  if (params.pickup?.trim()) {
    const pCoords = resolveLocationCoordinates(params.pickup);
    rides = rides.filter((r) =>
      matchesLocationQuery(r.pickupLocation, r.pickupCoordinates, params.pickup!, pCoords)
    );
  }

  if (params.destination?.trim()) {
    const dCoords = resolveLocationCoordinates(params.destination);
    rides = rides.filter((r) =>
      matchesLocationQuery(r.destinationLocation, r.destinationCoordinates, params.destination!, dCoords)
    );
  }

  if (params.departureDate?.trim()) {
    rides = rides.filter((r) => r.departureDate === params.departureDate);
  }

  if (params.seats && params.seats > 0) {
    rides = rides.filter((r) => r.availableSeats >= params.seats!);
  } else if (!params.includeFull) {
    rides = rides.filter((r) => r.availableSeats > 0);
  }

  if (params.vehicleType && params.vehicleType !== 'ALL') {
    rides = rides.filter((r) => r.vehicleType === params.vehicleType);
  }

  if (typeof params.maxPrice === 'number' && params.maxPrice > 0) {
    rides = rides.filter((r) => r.pricePerSeat <= params.maxPrice!);
  }

  return rides.sort((a, b) =>
    `${a.departureDate}T${a.departureTime}`.localeCompare(`${b.departureDate}T${b.departureTime}`)
  );
}

export async function getRideById(rideId: string): Promise<Ride | null> {
  const snap = await getDoc(doc(db, 'rides', rideId));
  return snap.exists() ? (snap.data() as Ride) : null;
}

export async function getHostedRides(hostId: string): Promise<Ride[]> {
  const q = query(collection(db, 'rides'), where('hostId', '==', hostId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as Ride)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createPublishedRide(input: {
  hostId: string;
  hostName: string;
  pickupLocation: string;
  destinationLocation: string;
  meetingPoint?: string;
  pickupInstructions?: string;
  departureDate: string;
  departureTime: string;
  vehicleType: VehicleType;
  vehicleModel?: string;
  availableSeats: number;
  pricingType: PricingType;
  pricePerSeat: number;
  description: string;
  source?: 'WEBSITE' | 'CLAUDE_MCP';
  createdFromDraftId?: string;
}): Promise<Ride> {
  const now = new Date().toISOString();
  const rideId = generateId('ride');
  const priceRupees = input.pricingType === 'FREE' ? 0 : Math.max(0, Math.round(input.pricePerSeat));
  const seats = Math.max(1, Math.min(12, Math.floor(input.availableSeats)));

  const ride: Ride = {
    rideId,
    hostId: input.hostId,
    hostName: input.hostName,
    rideType: 'SHARED',
    pickupLocation: input.pickupLocation.trim(),
    pickupCoordinates: resolveLocationCoordinates(input.pickupLocation),
    destinationLocation: input.destinationLocation.trim(),
    destinationCoordinates: resolveLocationCoordinates(input.destinationLocation),
    meetingPoint: input.meetingPoint?.trim() || '',
    pickupInstructions: input.pickupInstructions?.trim() || '',
    departureDate: input.departureDate,
    departureTime: input.departureTime,
    vehicleType: input.vehicleType,
    vehicleModel: input.vehicleModel?.trim() || '',
    availableSeats: seats,
    totalSeats: seats,
    pricingType: input.pricingType,
    pricePerSeat: priceRupees,
    pricePerSeatPaise: rupeesToPaise(priceRupees),
    description: input.description.trim(),
    status: 'PUBLISHED',
    source: input.source || 'WEBSITE',
    createdFromDraftId: input.createdFromDraftId,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'rides', rideId), ride);
  return ride;
}

export async function updateHostedRide(
  rideId: string,
  hostId: string,
  updates: Partial<
    Pick<
      Ride,
      | 'pickupLocation'
      | 'destinationLocation'
      | 'meetingPoint'
      | 'departureDate'
      | 'departureTime'
      | 'pricePerSeat'
      | 'description'
      | 'status'
    >
  >
): Promise<void> {
  const ref = doc(db, 'rides', rideId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Ride not found.');
  const existing = snap.data() as Ride;
  if (existing.hostId !== hostId) throw new Error('You do not have permission to edit this ride.');

  const payload: Record<string, unknown> = {
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  if (typeof updates.pricePerSeat === 'number') {
    payload.pricePerSeatPaise = rupeesToPaise(updates.pricePerSeat);
  }
  await updateDoc(ref, payload);
}

// ---------- RIDE DRAFTS (CLAUDE_MCP & WEBSITE) ----------

export async function getUserDrafts(userId: string): Promise<RideDraft[]> {
  const q = query(collection(db, 'rideDrafts'), where('userId', '==', userId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as RideDraft)
    .filter((d) => d.status === 'DRAFT')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getDraftById(draftId: string): Promise<RideDraft | null> {
  const snap = await getDoc(doc(db, 'rideDrafts', draftId));
  return snap.exists() ? (snap.data() as RideDraft) : null;
}

export async function createRideDraft(input: {
  userId: string;
  source?: 'WEBSITE' | 'CLAUDE_MCP';
  pickupLocation: string;
  destinationLocation: string;
  meetingPoint?: string;
  pickupInstructions?: string;
  departureDate: string;
  departureTime: string;
  vehicleType: VehicleType;
  availableSeats: number;
  pricingType: PricingType;
  pricePerSeat: number;
  totalExpenses?: number;
  description: string;
}): Promise<RideDraft> {
  const now = new Date().toISOString();
  const draftId = generateId('drf');
  const priceRupees = input.pricingType === 'FREE' ? 0 : Math.max(0, Math.round(input.pricePerSeat));
  const seats = Math.max(1, Math.min(12, Math.floor(input.availableSeats)));

  const draft: RideDraft = {
    draftId,
    userId: input.userId,
    source: input.source || 'WEBSITE',
    draftType: 'RIDE_LISTING',
    rideType: 'SHARED',
    pickupLocation: input.pickupLocation.trim(),
    pickupCoordinates: resolveLocationCoordinates(input.pickupLocation),
    destinationLocation: input.destinationLocation.trim(),
    destinationCoordinates: resolveLocationCoordinates(input.destinationLocation),
    meetingPoint: input.meetingPoint?.trim() || '',
    pickupInstructions: input.pickupInstructions?.trim() || '',
    departureDate: input.departureDate,
    departureTime: input.departureTime,
    vehicleType: input.vehicleType,
    availableSeats: seats,
    pricingType: input.pricingType,
    pricePerSeat: priceRupees,
    pricePerSeatPaise: rupeesToPaise(priceRupees),
    totalExpenses: input.totalExpenses,
    description: input.description.trim(),
    status: 'DRAFT',
    version: 1,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'rideDrafts', draftId), draft);
  return draft;
}

export async function updateRideDraft(
  draftId: string,
  userId: string,
  updates: Partial<
    Pick<
      RideDraft,
      | 'pickupLocation'
      | 'destinationLocation'
      | 'meetingPoint'
      | 'pickupInstructions'
      | 'departureDate'
      | 'departureTime'
      | 'vehicleType'
      | 'availableSeats'
      | 'pricingType'
      | 'pricePerSeat'
      | 'description'
    >
  >,
  expectedVersion?: number
): Promise<RideDraft> {
  const ref = doc(db, 'rideDrafts', draftId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Draft not found.');
    const existing = snap.data() as RideDraft;
    if (existing.userId !== userId) {
      throw new Error('You do not have permission to edit this draft.');
    }
    if (typeof expectedVersion === 'number' && existing.version !== expectedVersion) {
      throw new Error('This draft was updated elsewhere. Please refresh and try again.');
    }

    const nextPrice =
      updates.pricingType === 'FREE'
        ? 0
        : typeof updates.pricePerSeat === 'number'
        ? Math.max(0, Math.round(updates.pricePerSeat))
        : existing.pricePerSeat;

    const updated: RideDraft = {
      ...existing,
      ...updates,
      pickupCoordinates: updates.pickupLocation
        ? resolveLocationCoordinates(updates.pickupLocation)
        : existing.pickupCoordinates,
      destinationCoordinates: updates.destinationLocation
        ? resolveLocationCoordinates(updates.destinationLocation)
        : existing.destinationCoordinates,
      pricePerSeat: nextPrice,
      pricePerSeatPaise: rupeesToPaise(nextPrice),
      version: existing.version + 1,
      updatedAt: new Date().toISOString(),
    };
    tx.set(ref, updated);
    return updated;
  });
}

export async function deleteRideDraft(draftId: string, userId: string): Promise<void> {
  const ref = doc(db, 'rideDrafts', draftId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const existing = snap.data() as RideDraft;
  if (existing.userId !== userId) {
    throw new Error('You do not have permission to delete this draft.');
  }
  await deleteDoc(ref);
}

export async function publishDraftToRide(
  draftId: string,
  userId: string,
  hostName: string
): Promise<Ride> {
  const draftRef = doc(db, 'rideDrafts', draftId);
  const rideId = generateId('ride');
  const rideRef = doc(db, 'rides', rideId);

  const publishedRide = await runTransaction(db, async (tx) => {
    const snap = await tx.get(draftRef);
    if (!snap.exists()) throw new Error('Draft not found.');
    const draft = snap.data() as RideDraft;
    if (draft.userId !== userId) throw new Error('You can only publish your own drafts.');
    if (draft.status !== 'DRAFT') throw new Error('This draft has already been published.');
    if (!draft.pickupLocation || !draft.destinationLocation) {
      throw new Error('Pickup and destination are required before publishing.');
    }
    if (draft.pickupLocation.toLowerCase() === draft.destinationLocation.toLowerCase()) {
      throw new Error('Pickup and destination cannot be identical.');
    }

    const now = new Date().toISOString();
    const ride: Ride = {
      rideId,
      hostId: userId,
      hostName,
      rideType: 'SHARED',
      pickupLocation: draft.pickupLocation,
      pickupCoordinates: draft.pickupCoordinates ?? resolveLocationCoordinates(draft.pickupLocation),
      destinationLocation: draft.destinationLocation,
      destinationCoordinates:
        draft.destinationCoordinates ?? resolveLocationCoordinates(draft.destinationLocation),
      meetingPoint: draft.meetingPoint || '',
      pickupInstructions: draft.pickupInstructions || '',
      departureDate: draft.departureDate,
      departureTime: draft.departureTime,
      vehicleType: draft.vehicleType,
      availableSeats: draft.availableSeats,
      totalSeats: draft.availableSeats,
      pricingType: draft.pricingType,
      pricePerSeat: draft.pricePerSeat,
      pricePerSeatPaise: draft.pricePerSeatPaise,
      description: draft.description,
      status: 'PUBLISHED',
      source: draft.source,
      createdFromDraftId: draft.draftId,
      createdAt: now,
      updatedAt: now,
    };

    tx.set(rideRef, ride);
    tx.update(draftRef, {
      status: 'PUBLISHED',
      publishedRideId: rideId,
      version: draft.version + 1,
      updatedAt: now,
    });
    return ride;
  });

  await createNotification({
    userId,
    title: 'Ride Published!',
    message: `Your shared ride from ${publishedRide.pickupLocation} to ${publishedRide.destinationLocation} is now live in the marketplace.`,
    type: 'RIDE_UPDATED',
    link: `/pool/${publishedRide.rideId}`,
  });

  return publishedRide;
}

// ---------- TRANSACTIONAL SEAT RESERVATION & BOOKINGS ----------

export async function reserveSharedRideSeats(input: {
  rideId: string;
  userId: string;
  passengerName: string;
  passengerEmail: string;
  seatCount: number;
  notes?: string;
}): Promise<Booking> {
  const safeSeats = Math.floor(input.seatCount);
  if (safeSeats < 1) throw new Error('Please reserve at least 1 seat.');

  const rideRef = doc(db, 'rides', input.rideId);
  const bookingId = generateId('bkg');
  const bookingRef = doc(db, 'bookings', bookingId);

  const result = await runTransaction(db, async (tx) => {
    const rideSnap = await tx.get(rideRef);
    if (!rideSnap.exists()) throw new Error('This ride no longer exists.');
    const ride = rideSnap.data() as Ride;

    if (ride.status !== 'PUBLISHED') {
      throw new Error('This ride is not currently open for reservations.');
    }
    if (isDepartureInPast(ride.departureDate, ride.departureTime)) {
      throw new Error('This ride has already departed.');
    }
    if (ride.hostId === input.userId) {
      throw new Error('You cannot reserve a seat on your own hosted ride.');
    }
    if (ride.availableSeats < safeSeats) {
      throw new Error(
        `Only ${ride.availableSeats} seat${ride.availableSeats === 1 ? '' : 's'} remaining on this ride.`
      );
    }

    const totals = calculateSharedBookingTotal(ride.pricePerSeatPaise, safeSeats);
    const remaining = ride.availableSeats - safeSeats;
    const now = new Date().toISOString();

    const booking: Booking = {
      bookingId,
      bookingReference: generateBookingReference(),
      userId: input.userId,
      passengerName: input.passengerName,
      passengerEmail: input.passengerEmail,
      rideId: ride.rideId,
      hostId: ride.hostId,
      hostName: ride.hostName,
      bookingType: 'SHARED',
      vehicleType: ride.vehicleType,
      pickupLocation: ride.pickupLocation,
      pickupCoordinates: ride.pickupCoordinates,
      destinationLocation: ride.destinationLocation,
      destinationCoordinates: ride.destinationCoordinates,
      departureDate: ride.departureDate,
      departureTime: ride.departureTime,
      seatCount: safeSeats,
      baseAmountPaise: totals.baseAmountPaise,
      platformFeePaise: totals.platformFeePaise,
      totalAmountPaise: totals.totalAmountPaise,
      totalAmount: totals.totalAmount,
      status: 'CONFIRMED',
      notes: input.notes?.trim() || '',
      createdAt: now,
      updatedAt: now,
    };

    tx.set(bookingRef, booking);
    tx.update(rideRef, {
      availableSeats: remaining,
      lastBookingId: bookingId,
      status: remaining === 0 ? 'FULL' : 'PUBLISHED',
      updatedAt: now,
    });

    return { booking, hostId: ride.hostId, remaining };
  });

  // Notify host asynchronously
  createNotification({
    userId: result.hostId,
    title: 'Seat Reserved!',
    message: `${input.passengerName} reserved ${safeSeats} seat${safeSeats > 1 ? 's' : ''} on your ride to ${result.booking.destinationLocation}. ${result.remaining} seat${result.remaining === 1 ? '' : 's'} left.`,
    type: 'SEAT_RESERVED',
    link: `/my-rides/hosting`,
  }).catch(() => {});

  return result.booking;
}

export async function createPrivateRideRequest(input: {
  userId: string;
  passengerName: string;
  passengerEmail: string;
  vehicleType: VehicleType;
  pickupLocation: string;
  destinationLocation: string;
  departureDate: string;
  departureTime: string;
  seatCount: number;
  baseAmountPaise: number;
  platformFeePaise: number;
  totalAmountPaise: number;
  distanceKm: number;
  durationMinutes: number;
  notes?: string;
}): Promise<Booking> {
  const bookingId = generateId('bkg');
  const now = new Date().toISOString();

  const booking: Booking = {
    bookingId,
    bookingReference: generateBookingReference(),
    userId: input.userId,
    passengerName: input.passengerName,
    passengerEmail: input.passengerEmail,
    rideId: null,
    hostId: null,
    bookingType: 'PRIVATE',
    vehicleType: input.vehicleType,
    pickupLocation: input.pickupLocation.trim(),
    pickupCoordinates: resolveLocationCoordinates(input.pickupLocation),
    destinationLocation: input.destinationLocation.trim(),
    destinationCoordinates: resolveLocationCoordinates(input.destinationLocation),
    departureDate: input.departureDate,
    departureTime: input.departureTime,
    seatCount: input.seatCount,
    baseAmountPaise: input.baseAmountPaise,
    platformFeePaise: input.platformFeePaise,
    totalAmountPaise: input.totalAmountPaise,
    totalAmount: Math.round(input.totalAmountPaise / 100),
    distanceKm: input.distanceKm,
    durationMinutes: input.durationMinutes,
    status: 'PENDING',
    notes: input.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'bookings', bookingId), booking);

  createNotification({
    userId: input.userId,
    title: 'Private Ride Request Submitted',
    message: `Request ${booking.bookingReference} (${booking.vehicleType}) from ${booking.pickupLocation} to ${booking.destinationLocation} is pending driver acceptance.`,
    type: 'BOOKING_REQUEST',
    link: `/bookings/${bookingId}`,
  }).catch(() => {});

  return booking;
}

export async function cancelBooking(bookingId: string, userId: string): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId);

  const info = await runTransaction(db, async (tx) => {
    const bSnap = await tx.get(bookingRef);
    if (!bSnap.exists()) throw new Error('Booking not found.');
    const booking = bSnap.data() as Booking;

    if (booking.userId !== userId && booking.hostId !== userId) {
      throw new Error('You do not have permission to cancel this booking.');
    }
    if (booking.status === 'CANCELLED') {
      throw new Error('This booking is already cancelled.');
    }
    if (booking.status === 'COMPLETED') {
      throw new Error('Completed bookings cannot be cancelled.');
    }

    const now = new Date().toISOString();

    // Restore seats for shared rides
    if (booking.bookingType === 'SHARED' && booking.rideId) {
      const rideRef = doc(db, 'rides', booking.rideId);
      const rSnap = await tx.get(rideRef);
      if (rSnap.exists()) {
        const ride = rSnap.data() as Ride;
        const restored = Math.min(ride.totalSeats, ride.availableSeats + booking.seatCount);
        tx.update(rideRef, {
          availableSeats: restored,
          lastBookingId: bookingId,
          status: ride.status === 'FULL' ? 'PUBLISHED' : ride.status,
          updatedAt: now,
        });
      }
    }

    tx.update(bookingRef, { status: 'CANCELLED', updatedAt: now });
    return booking;
  });

  const targetUser = info.hostId && info.hostId !== userId ? info.hostId : info.userId;
  createNotification({
    userId: targetUser,
    title: 'Booking Cancelled',
    message: `Booking ${info.bookingReference} (${info.pickupLocation} → ${info.destinationLocation}) has been cancelled.`,
    type: 'RIDE_CANCELLED',
    link: `/bookings/${bookingId}`,
  }).catch(() => {});
}

export async function getUserBookings(userId: string): Promise<Booking[]> {
  const q = query(collection(db, 'bookings'), where('userId', '==', userId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as Booking)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getBookingById(bookingId: string): Promise<Booking | null> {
  const snap = await getDoc(doc(db, 'bookings', bookingId));
  return snap.exists() ? (snap.data() as Booking) : null;
}

export async function getRideBookings(rideId: string): Promise<Booking[]> {
  const q = query(collection(db, 'bookings'), where('rideId', '==', rideId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as Booking)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPendingPrivateRequests(): Promise<Booking[]> {
  const q = query(
    collection(db, 'bookings'),
    where('bookingType', '==', 'PRIVATE'),
    where('status', '==', 'PENDING')
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as Booking)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updatePrivateRequestStatus(
  bookingId: string,
  driverId: string,
  driverName: string,
  status: 'CONFIRMED' | 'CANCELLED'
): Promise<void> {
  const ref = doc(db, 'bookings', bookingId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Request not found.');
  const booking = snap.data() as Booking;

  await updateDoc(ref, {
    status,
    hostId: status === 'CONFIRMED' ? driverId : booking.hostId,
    hostName: status === 'CONFIRMED' ? driverName : booking.hostName,
    updatedAt: new Date().toISOString(),
  });

  createNotification({
    userId: booking.userId,
    title: status === 'CONFIRMED' ? 'Private Ride Accepted' : 'Private Ride Declined',
    message:
      status === 'CONFIRMED'
        ? `${driverName} accepted your private ride request ${booking.bookingReference}.`
        : `Your private ride request ${booking.bookingReference} was declined.`,
    type: 'BOOKING_STATUS_CHANGED',
    link: `/bookings/${bookingId}`,
  }).catch(() => {});
}

// ---------- VEHICLES ----------

export async function getUserVehicles(ownerId: string): Promise<Vehicle[]> {
  const q = query(collection(db, 'vehicles'), where('ownerId', '==', ownerId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as Vehicle);
}

export async function addVehicle(input: {
  ownerId: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  registrationNumber: string;
  passengerCapacity: number;
}): Promise<Vehicle> {
  const id = generateId('veh');
  const vehicle: Vehicle = {
    vehicleId: id,
    ownerId: input.ownerId,
    vehicleType: input.vehicleType,
    vehicleModel: input.vehicleModel.trim(),
    registrationNumber: input.registrationNumber.trim().toUpperCase(),
    passengerCapacity: Math.max(1, Math.min(12, input.passengerCapacity)),
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'vehicles', id), vehicle);
  return vehicle;
}

export async function deleteVehicle(vehicleId: string): Promise<void> {
  await deleteDoc(doc(db, 'vehicles', vehicleId));
}

// ---------- MCP CONNECTIONS ----------

export async function getUserMcpConnections(userId: string): Promise<McpConnection[]> {
  const q = query(collection(db, 'mcpConnections'), where('userId', '==', userId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data() as McpConnection)
    .sort((a, b) => b.connectedAt.localeCompare(a.connectedAt));
}

export async function revokeMcpConnection(connectionId: string): Promise<void> {
  await updateDoc(doc(db, 'mcpConnections', connectionId), {
    revokedAt: new Date().toISOString(),
  });
}
