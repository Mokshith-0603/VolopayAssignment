import { FareBreakdown, VehicleType } from '@/types';

export interface VehicleCategoryConfig {
  type: VehicleType;
  label: string;
  tagline: string;
  capacity: number;
  baseFarePaise: number;
  perKmPaise: number;
  perMinutePaise: number;
  availableForPrivate: boolean;
}

// Configurable demonstration rates in integer paise (INR × 100).
// Formula: Fare = Base Fare + (Distance × Per KM Rate) + (Duration × Per Minute Rate)
export const VEHICLE_CONFIGS: Record<VehicleType, VehicleCategoryConfig> = {
  BIKE: {
    type: 'BIKE',
    label: 'Bike',
    tagline: 'Budget solo travel',
    capacity: 1,
    baseFarePaise: 2000, // ₹20
    perKmPaise: 600, // ₹6/km
    perMinutePaise: 50, // ₹0.50/min
    availableForPrivate: true,
  },
  AUTO: {
    type: 'AUTO',
    label: 'Auto',
    tagline: 'Affordable short trips',
    capacity: 3,
    baseFarePaise: 3000, // ₹30
    perKmPaise: 1100, // ₹11/km
    perMinutePaise: 100, // ₹1/min
    availableForPrivate: true,
  },
  MINI: {
    type: 'MINI',
    label: 'Mini',
    tagline: 'Economical private car',
    capacity: 4,
    baseFarePaise: 5000, // ₹50
    perKmPaise: 1300, // ₹13/km
    perMinutePaise: 150, // ₹1.50/min
    availableForPrivate: true,
  },
  SEDAN: {
    type: 'SEDAN',
    label: 'Sedan',
    tagline: 'Comfortable private travel',
    capacity: 4,
    baseFarePaise: 7000, // ₹70
    perKmPaise: 1600, // ₹16/km
    perMinutePaise: 200, // ₹2/min
    availableForPrivate: true,
  },
  SUV: {
    type: 'SUV',
    label: 'SUV',
    tagline: 'Spacious group travel',
    capacity: 6,
    baseFarePaise: 10000, // ₹100
    perKmPaise: 2100, // ₹21/km
    perMinutePaise: 250, // ₹2.50/min
    availableForPrivate: true,
  },
  OTHER: {
    type: 'OTHER',
    label: 'Other',
    tagline: 'Custom vehicle',
    capacity: 4,
    baseFarePaise: 6000,
    perKmPaise: 1400,
    perMinutePaise: 150,
    availableForPrivate: false,
  },
};

export const PRIVATE_VEHICLE_CATEGORIES = (
  ['BIKE', 'AUTO', 'MINI', 'SEDAN', 'SUV'] as VehicleType[]
).map((t) => VEHICLE_CONFIGS[t]);

// Proposed demonstration platform fees (clearly labeled as assumptions)
export const SHARED_SEAT_PLATFORM_FEE_PAISE = 500; // ₹5 per seat reservation
export const PRIVATE_COMMISSION_RATE = 0.08; // 8% commission assumption on private bookings

export function rupeesToPaise(rupees: number): number {
  return Math.round((Number.isFinite(rupees) ? rupees : 0) * 100);
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function calculatePrivateFare(
  vehicleType: VehicleType,
  distanceKm: number,
  durationMinutes: number,
  distanceSource: 'OSRM_ROAD' | 'ESTIMATED_ROAD' = 'ESTIMATED_ROAD'
): FareBreakdown {
  const cfg = VEHICLE_CONFIGS[vehicleType] ?? VEHICLE_CONFIGS.MINI;
  const safeDistance = Math.max(0.5, distanceKm);
  const safeDuration = Math.max(3, durationMinutes);

  const baseFarePaise = cfg.baseFarePaise;
  const distanceChargePaise = Math.round(safeDistance * cfg.perKmPaise);
  const timeChargePaise = Math.round(safeDuration * cfg.perMinutePaise);
  const subtotalPaise = baseFarePaise + distanceChargePaise + timeChargePaise;
  // Demonstration platform fee included transparently
  const platformFeePaise = Math.round(subtotalPaise * PRIVATE_COMMISSION_RATE);
  const totalPaise = subtotalPaise + platformFeePaise;

  return {
    vehicleType: cfg.type,
    label: cfg.label,
    capacity: cfg.capacity,
    distanceKm: Math.round(safeDistance * 10) / 10,
    durationMinutes: Math.round(safeDuration),
    baseFarePaise,
    distanceChargePaise,
    timeChargePaise,
    platformFeePaise,
    totalPaise,
    baseFare: paiseToRupees(baseFarePaise),
    distanceCharge: paiseToRupees(distanceChargePaise),
    timeCharge: paiseToRupees(timeChargePaise),
    platformFee: paiseToRupees(platformFeePaise),
    total: Math.round(paiseToRupees(totalPaise)),
    isDemoPricing: true,
    distanceSource,
  };
}

export function calculateAllPrivateFares(
  distanceKm: number,
  durationMinutes: number,
  passengerCount = 1,
  distanceSource: 'OSRM_ROAD' | 'ESTIMATED_ROAD' = 'ESTIMATED_ROAD'
): FareBreakdown[] {
  return PRIVATE_VEHICLE_CATEGORIES.filter((v) => v.capacity >= passengerCount).map((v) =>
    calculatePrivateFare(v.type, distanceKm, durationMinutes, distanceSource)
  );
}

export function calculateSharedBookingTotal(pricePerSeatPaise: number, seatCount: number) {
  const safeSeats = Math.max(1, Math.floor(seatCount));
  const baseAmountPaise = pricePerSeatPaise * safeSeats;
  const platformFeePaise = pricePerSeatPaise > 0 ? SHARED_SEAT_PLATFORM_FEE_PAISE * safeSeats : 0;
  const totalAmountPaise = baseAmountPaise + platformFeePaise;
  return {
    baseAmountPaise,
    platformFeePaise,
    totalAmountPaise,
    totalAmount: paiseToRupees(totalAmountPaise),
  };
}

export function calculateSplitExpensePerSeat(totalExpensesRupees: number, seats: number): number {
  const safeSeats = Math.max(1, Math.floor(seats));
  // Split between passengers + driver (seats + 1)
  return Math.max(0, Math.round(totalExpensesRupees / (safeSeats + 1)));
}
