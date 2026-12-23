export type AccountType = 'PASSENGER' | 'HOST' | 'BOTH';

export type RideType = 'PRIVATE' | 'SHARED';

export type VehicleType = 'BIKE' | 'AUTO' | 'MINI' | 'SEDAN' | 'SUV' | 'OTHER';

export type RideStatus = 'PUBLISHED' | 'FULL' | 'CANCELLED' | 'COMPLETED';

export type DraftSource = 'CLAUDE_MCP' | 'WEBSITE';

export type DraftStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type PricingType = 'FREE' | 'FIXED' | 'SPLIT_EXPENSES';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export type NotificationType =
  | 'BOOKING_REQUEST'
  | 'SEAT_RESERVED'
  | 'RIDE_UPDATED'
  | 'RIDE_CANCELLED'
  | 'BOOKING_STATUS_CHANGED'
  | 'DRAFT_CREATED';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface PresetLocation {
  id: string;
  name: string;
  shortName: string;
  address: string;
  city: string;
  category: 'campus' | 'station' | 'airport' | 'hub' | 'landmark';
  coordinates: Coordinates;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  profileImage?: string;
  accountType: AccountType;
  preferredVehicle?: VehicleType;
  isDemoAccount?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Ride {
  rideId: string;
  hostId: string;
  hostName: string;
  rideType: RideType;
  pickupLocation: string;
  pickupCoordinates: Coordinates | null;
  destinationLocation: string;
  destinationCoordinates: Coordinates | null;
  meetingPoint?: string;
  pickupInstructions?: string;
  departureDate: string; // YYYY-MM-DD (IST)
  departureTime: string; // HH:mm (24h IST)
  vehicleType: VehicleType;
  vehicleModel?: string;
  availableSeats: number;
  totalSeats: number;
  pricingType: PricingType;
  pricePerSeat: number; // INR rupees (display)
  pricePerSeatPaise: number; // integer paise (internal)
  estimatedFare?: number;
  estimatedFarePaise?: number;
  distanceKm?: number;
  durationMinutes?: number;
  description: string;
  status: RideStatus;
  source?: DraftSource;
  createdFromDraftId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RideDraft {
  draftId: string;
  userId: string;
  source: DraftSource;
  draftType: 'RIDE_LISTING' | 'PRIVATE_REQUEST';
  rideType: RideType;
  pickupLocation: string;
  pickupCoordinates: Coordinates | null;
  destinationLocation: string;
  destinationCoordinates: Coordinates | null;
  meetingPoint?: string;
  pickupInstructions?: string;
  departureDate: string;
  departureTime: string;
  vehicleType: VehicleType;
  passengerCount?: number;
  availableSeats: number;
  pricingType: PricingType;
  pricePerSeat: number;
  pricePerSeatPaise: number;
  totalExpenses?: number;
  description: string;
  status: DraftStatus;
  version: number;
  idempotencyKey?: string;
  publishedRideId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  bookingId: string;
  bookingReference: string;
  userId: string;
  passengerName: string;
  passengerEmail: string;
  rideId: string | null;
  hostId: string | null;
  hostName?: string;
  bookingType: RideType;
  vehicleType: VehicleType;
  pickupLocation: string;
  pickupCoordinates?: Coordinates | null;
  destinationLocation: string;
  destinationCoordinates?: Coordinates | null;
  departureDate: string;
  departureTime: string;
  seatCount: number;
  baseAmountPaise: number;
  platformFeePaise: number;
  totalAmountPaise: number;
  totalAmount: number; // INR rupees for display
  distanceKm?: number;
  durationMinutes?: number;
  status: BookingStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Vehicle {
  vehicleId: string;
  ownerId: string;
  vehicleType: VehicleType;
  vehicleModel: string;
  registrationNumber: string;
  passengerCapacity: number;
  createdAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface McpConnection {
  connectionId: string;
  userId: string;
  clientId: string;
  clientName?: string;
  scopes: string[];
  connectedAt: string;
  lastUsedAt: string;
  revokedAt: string | null;
}

export interface FareBreakdown {
  vehicleType: VehicleType;
  label: string;
  capacity: number;
  distanceKm: number;
  durationMinutes: number;
  baseFarePaise: number;
  distanceChargePaise: number;
  timeChargePaise: number;
  platformFeePaise: number;
  totalPaise: number;
  baseFare: number;
  distanceCharge: number;
  timeCharge: number;
  platformFee: number;
  total: number;
  isDemoPricing: true;
  distanceSource: 'OSRM_ROAD' | 'ESTIMATED_ROAD';
}
