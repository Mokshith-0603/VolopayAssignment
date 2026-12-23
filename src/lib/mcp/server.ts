import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  fetchRoadRoute,
  resolveLocationCoordinates,
  searchPresetLocations,
} from '@/lib/locations';
import {
  calculateAllPrivateFares,
  calculatePrivateFare,
  calculateSharedBookingTotal,
  rupeesToPaise,
} from '@/lib/pricing';
import { generateId } from '@/lib/utils';
import {
  McpAuthContext,
  serverCreateDraft,
  serverGetMyBookings,
  serverGetMyHostedRides,
  serverGetRideDetails,
  serverGetUserProfile,
  serverListMyDrafts,
  serverSearchPoolRides,
  serverUpdateDraft,
} from '@/lib/mcp/firestore-server';
import { RideDraft, VehicleType } from '@/types';

function okJson(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

export function createWeGoVroomMcpServer(auth: McpAuthContext, baseUrl: string): McpServer {
  const server = new McpServer({
    name: 'wegovroom-mcp',
    version: '1.0.0',
  });

  // Tool 1: get_my_profile
  server.tool(
    'get_my_profile',
    'Retrieve the authenticated WeGoVroom user profile.',
    {},
    async () => {
      const profile = await serverGetUserProfile(auth);
      return okJson(
        profile || {
          uid: auth.userId,
          email: auth.email,
          fullName: auth.name,
        }
      );
    }
  );

  // Tool 2: search_locations
  server.tool(
    'search_locations',
    'Search and resolve location names across India (Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune, Kolkata, Amaravati, Vijayawada, and more).',
    {
      query: z.string().min(1).describe('Location name or keyword'),
      limit: z.number().int().min(1).max(10).optional(),
    },
    async ({ query, limit }) => {
      const matches = searchPresetLocations(query, limit ?? 6).map((l) => ({
        name: l.name,
        address: l.address,
        city: l.city,
        latitude: l.coordinates.lat,
        longitude: l.coordinates.lng,
      }));
      return okJson({ query, locations: matches });
    }
  );

  // Tool 3: search_pool_rides
  server.tool(
    'search_pool_rides',
    'Search real published shared rides in WeGoVroom Firestore.',
    {
      pickup: z.string().optional(),
      destination: z.string().optional(),
      departureDate: z.string().optional().describe('YYYY-MM-DD in IST'),
      seats: z.number().int().min(1).max(8).optional(),
      maxPrice: z.number().min(0).optional().describe('Maximum fare per seat in INR'),
    },
    async ({ pickup, destination, departureDate, seats, maxPrice }) => {
      const rides = await serverSearchPoolRides({
        pickup,
        destination,
        departureDate,
        seats,
        maxPrice,
      });
      return okJson({
        count: rides.length,
        rides: rides.map((r) => ({
          rideId: r.rideId,
          hostName: r.hostName,
          pickupLocation: r.pickupLocation,
          destinationLocation: r.destinationLocation,
          meetingPoint: r.meetingPoint,
          departureDate: r.departureDate,
          departureTime: r.departureTime,
          vehicleType: r.vehicleType,
          availableSeats: r.availableSeats,
          totalSeats: r.totalSeats,
          pricePerSeat: r.pricePerSeat,
          currency: 'INR',
          rideUrl: `${baseUrl}/pool/${r.rideId}`,
        })),
      });
    }
  );

  // Tool 4: get_private_ride_quotes
  server.tool(
    'get_private_ride_quotes',
    'Calculate deterministic private ride fare estimates (Bike, Auto, Mini, Sedan, SUV) in INR.',
    {
      pickup: z.string().min(1),
      destination: z.string().min(1),
      passengerCount: z.number().int().min(1).max(6).optional(),
      vehicleCategory: z.enum(['BIKE', 'AUTO', 'MINI', 'SEDAN', 'SUV']).optional(),
    },
    async ({ pickup, destination, passengerCount, vehicleCategory }) => {
      const from = resolveLocationCoordinates(pickup);
      const to = resolveLocationCoordinates(destination);
      if (!from || !to) {
        return okJson({
          error: 'Could not resolve coordinates for pickup or destination. Use search_locations first.',
        });
      }
      const route = await fetchRoadRoute(from, to);
      const quotes = vehicleCategory
        ? [calculatePrivateFare(vehicleCategory, route.distanceKm, route.durationMinutes, route.source)]
        : calculateAllPrivateFares(route.distanceKm, route.durationMinutes, passengerCount ?? 1, route.source);

      return okJson({
        pickup,
        destination,
        distanceKm: route.distanceKm,
        durationMinutes: route.durationMinutes,
        distanceSource: route.source,
        isDemoPricing: true,
        currency: 'INR',
        quotes,
      });
    }
  );

  // Tool 5: compare_ride_options
  server.tool(
    'compare_ride_options',
    'Return factual shared-ride listings alongside private-ride fare estimates so Claude can compare options.',
    {
      pickup: z.string().min(1),
      destination: z.string().min(1),
      departureDate: z.string().optional(),
      passengerCount: z.number().int().min(1).max(6).optional(),
    },
    async ({ pickup, destination, departureDate, passengerCount }) => {
      const seats = passengerCount ?? 1;
      const sharedRides = await serverSearchPoolRides({
        pickup,
        destination,
        departureDate,
        seats,
      });
      const from = resolveLocationCoordinates(pickup);
      const to = resolveLocationCoordinates(destination);
      let privateQuotes: unknown[] = [];
      if (from && to) {
        const route = await fetchRoadRoute(from, to);
        privateQuotes = calculateAllPrivateFares(
          route.distanceKm,
          route.durationMinutes,
          seats,
          route.source
        );
      }
      return okJson({
        pickup,
        destination,
        departureDate: departureDate || 'any',
        passengerCount: seats,
        sharedRides: sharedRides.map((r) => ({
          rideId: r.rideId,
          hostName: r.hostName,
          departureDate: r.departureDate,
          departureTime: r.departureTime,
          vehicleType: r.vehicleType,
          availableSeats: r.availableSeats,
          pricePerSeat: r.pricePerSeat,
          totalForPassengers: r.pricePerSeat * seats,
          rideUrl: `${baseUrl}/pool/${r.rideId}`,
        })),
        privateQuotes,
      });
    }
  );

  // Tool 6: create_pool_ride_draft (PRIMARY ASSIGNMENT TOOL)
  server.tool(
    'create_pool_ride_draft',
    'Create a real unpublished shared-ride draft in Firebase Firestore with source=CLAUDE_MCP so the user can review, edit, and publish it on WeGoVroom.',
    {
      pickupLocation: z.string().min(2),
      destinationLocation: z.string().min(2),
      departureDate: z.string().describe('YYYY-MM-DD in IST'),
      departureTime: z.string().describe('HH:mm in 24-hour IST format (e.g. 17:00)'),
      meetingPoint: z.string().optional(),
      vehicleType: z.enum(['BIKE', 'AUTO', 'MINI', 'SEDAN', 'SUV', 'OTHER']).optional(),
      availableSeats: z.number().int().min(1).max(8),
      pricingType: z.enum(['FREE', 'FIXED', 'SPLIT_EXPENSES']).optional(),
      pricePerSeat: z.number().min(0).describe('Fare per seat in INR'),
      description: z.string().optional(),
      idempotencyKey: z.string().optional(),
    },
    async (input) => {
      const now = new Date().toISOString();
      const draftId = generateId('drf');
      const pricingType = input.pricingType ?? (input.pricePerSeat === 0 ? 'FREE' : 'FIXED');
      const priceRupees = pricingType === 'FREE' ? 0 : Math.round(input.pricePerSeat);

      const draft: RideDraft = {
        draftId,
        userId: auth.userId,
        source: 'CLAUDE_MCP',
        draftType: 'RIDE_LISTING',
        rideType: 'SHARED',
        pickupLocation: input.pickupLocation.trim(),
        pickupCoordinates: resolveLocationCoordinates(input.pickupLocation),
        destinationLocation: input.destinationLocation.trim(),
        destinationCoordinates: resolveLocationCoordinates(input.destinationLocation),
        meetingPoint: input.meetingPoint?.trim() || '',
        pickupInstructions: '',
        departureDate: input.departureDate,
        departureTime: input.departureTime,
        vehicleType: (input.vehicleType ?? 'MINI') as VehicleType,
        availableSeats: input.availableSeats,
        pricingType,
        pricePerSeat: priceRupees,
        pricePerSeatPaise: rupeesToPaise(priceRupees),
        description: input.description?.trim() || '',
        status: 'DRAFT',
        version: 1,
        idempotencyKey: input.idempotencyKey,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await serverCreateDraft(draft, auth);
      return okJson({
        success: true,
        draftId: saved.draftId,
        status: saved.status,
        source: saved.source,
        message: 'Your ride draft has been saved to WeGoVroom.',
        editUrl: `${baseUrl}/my-rides/drafts/${saved.draftId}`,
        requiresConfirmation: true,
        summary: {
          route: `${saved.pickupLocation} → ${saved.destinationLocation}`,
          meetingPoint: saved.meetingPoint,
          departure: `${saved.departureDate} at ${saved.departureTime} IST`,
          seats: saved.availableSeats,
          pricePerSeat: `₹${saved.pricePerSeat}`,
        },
      });
    }
  );

  // Tool 7: list_my_drafts
  server.tool(
    'list_my_drafts',
    'List the authenticated user’s unpublished ride drafts.',
    {},
    async () => {
      const drafts = await serverListMyDrafts(auth);
      return okJson({
        count: drafts.length,
        drafts: drafts.map((d) => ({
          draftId: d.draftId,
          source: d.source,
          pickupLocation: d.pickupLocation,
          destinationLocation: d.destinationLocation,
          meetingPoint: d.meetingPoint,
          departureDate: d.departureDate,
          departureTime: d.departureTime,
          vehicleType: d.vehicleType,
          availableSeats: d.availableSeats,
          pricePerSeat: d.pricePerSeat,
          description: d.description,
          version: d.version,
          editUrl: `${baseUrl}/my-rides/drafts/${d.draftId}`,
        })),
      });
    }
  );

  // Tool 8: update_ride_draft
  server.tool(
    'update_ride_draft',
    'Update an unpublished ride draft owned by the authenticated user using optimistic concurrency.',
    {
      draftId: z.string().min(1),
      expectedVersion: z.number().int().min(1).optional(),
      pickupLocation: z.string().optional(),
      destinationLocation: z.string().optional(),
      departureDate: z.string().optional(),
      departureTime: z.string().optional(),
      meetingPoint: z.string().optional(),
      vehicleType: z.enum(['BIKE', 'AUTO', 'MINI', 'SEDAN', 'SUV', 'OTHER']).optional(),
      availableSeats: z.number().int().min(1).max(8).optional(),
      pricePerSeat: z.number().min(0).optional(),
      description: z.string().optional(),
    },
    async ({ draftId, expectedVersion, ...updates }) => {
      const cleanUpdates: Partial<RideDraft> = { ...updates };
      if (typeof updates.pricePerSeat === 'number') {
        cleanUpdates.pricePerSeat = Math.round(updates.pricePerSeat);
        cleanUpdates.pricePerSeatPaise = rupeesToPaise(cleanUpdates.pricePerSeat);
      }
      const updated = await serverUpdateDraft(draftId, cleanUpdates, expectedVersion, auth);
      return okJson({
        success: true,
        draftId: updated.draftId,
        version: updated.version,
        editUrl: `${baseUrl}/my-rides/drafts/${updated.draftId}`,
        draft: updated,
      });
    }
  );

  // Tool 9: get_my_bookings
  server.tool(
    'get_my_bookings',
    'Retrieve the authenticated user’s ride bookings and private ride requests.',
    {},
    async () => {
      const bookings = await serverGetMyBookings(auth);
      return okJson({
        count: bookings.length,
        bookings: bookings.map((b) => ({
          bookingId: b.bookingId,
          bookingReference: b.bookingReference,
          bookingType: b.bookingType,
          status: b.status,
          route: `${b.pickupLocation} → ${b.destinationLocation}`,
          departureDate: b.departureDate,
          departureTime: b.departureTime,
          seatCount: b.seatCount,
          totalAmount: b.totalAmount,
          bookingUrl: `${baseUrl}/bookings/${b.bookingId}`,
        })),
      });
    }
  );

  // Tool 10: get_my_hosted_rides
  server.tool(
    'get_my_hosted_rides',
    'Retrieve the authenticated user’s published rides and live remaining seat counts.',
    {},
    async () => {
      const rides = await serverGetMyHostedRides(auth);
      return okJson({
        count: rides.length,
        rides: rides.map((r) => ({
          rideId: r.rideId,
          route: `${r.pickupLocation} → ${r.destinationLocation}`,
          departureDate: r.departureDate,
          departureTime: r.departureTime,
          status: r.status,
          availableSeats: r.availableSeats,
          totalSeats: r.totalSeats,
          pricePerSeat: r.pricePerSeat,
          rideUrl: `${baseUrl}/pool/${r.rideId}`,
        })),
      });
    }
  );

  // Tool 11: prepare_pool_reservation
  server.tool(
    'prepare_pool_reservation',
    'Prepare a shared-ride seat reservation summary for human confirmation without consuming seat inventory.',
    {
      rideId: z.string().min(1),
      seatCount: z.number().int().min(1).max(6),
    },
    async ({ rideId, seatCount }) => {
      const ride = await serverGetRideDetails(rideId, auth);
      if (!ride) return okJson({ error: 'Ride not found.' });
      if (ride.availableSeats < seatCount) {
        return okJson({
          error: `Only ${ride.availableSeats} seat(s) left on this ride.`,
          availableSeats: ride.availableSeats,
        });
      }
      const totals = calculateSharedBookingTotal(ride.pricePerSeatPaise, seatCount);
      return okJson({
        prepared: true,
        seatsConsumed: false,
        requiresConfirmation: true,
        rideId: ride.rideId,
        route: `${ride.pickupLocation} → ${ride.destinationLocation}`,
        departure: `${ride.departureDate} at ${ride.departureTime} IST`,
        seatCount,
        baseAmount: Math.round(totals.baseAmountPaise / 100),
        platformFee: Math.round(totals.platformFeePaise / 100),
        totalAmount: totals.totalAmount,
        confirmUrl: `${baseUrl}/pool/${ride.rideId}`,
      });
    }
  );

  // Tool 12: get_ride_details
  server.tool(
    'get_ride_details',
    'Retrieve details and live seat availability for a specific ride.',
    {
      rideId: z.string().min(1),
    },
    async ({ rideId }) => {
      const ride = await serverGetRideDetails(rideId, auth);
      if (!ride) return okJson({ error: 'Ride not found.' });
      return okJson({
        ...ride,
        rideUrl: `${baseUrl}/pool/${ride.rideId}`,
      });
    }
  );

  return server;
}
