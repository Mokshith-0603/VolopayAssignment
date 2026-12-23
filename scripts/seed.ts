/**
 * WeGoVroom Demonstration Seed Script
 *
 * Populates realistic fictional rides, sample host/passenger profiles, and
 * draft examples around VIT-AP, Vijayawada, Guntur, Amaravati, and Mangalagiri.
 * Dates are generated dynamically relative to the current IST date.
 *
 * Usage:
 *   Ensure FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_PROJECT_ID + CLIENT_EMAIL + PRIVATE_KEY)
 *   is set in your environment, then run:
 *     npm run seed
 *
 * Note: Never commit passwords or service account keys.
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { resolveLocationCoordinates } from '../src/lib/locations';
import { rupeesToPaise } from '../src/lib/pricing';
import { addDaysIST } from '../src/lib/utils';

function loadSa() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw && raw.trim().startsWith('{')) return JSON.parse(raw);
  const projectId = process.env.FIREBASE_PROJECT_ID || 'volopayassignment';
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (clientEmail && privateKey) return { projectId, clientEmail, privateKey };
  return null;
}

const DEMO_HOSTS = [
  { uid: 'demo_host_1', fullName: 'Aarav Reddy (Demo)', email: 'aarav.demo@wegovroom.example', vehicle: 'MINI' },
  { uid: 'demo_host_2', fullName: 'Priya Nair (Demo)', email: 'priya.demo@wegovroom.example', vehicle: 'SEDAN' },
  { uid: 'demo_host_3', fullName: 'Karthik Varma (Demo)', email: 'karthik.demo@wegovroom.example', vehicle: 'SUV' },
  { uid: 'demo_host_4', fullName: 'Sneha Rao (Demo)', email: 'sneha.demo@wegovroom.example', vehicle: 'MINI' },
  { uid: 'demo_host_5', fullName: 'Rohan Kulkarni (Demo)', email: 'rohan.demo@wegovroom.example', vehicle: 'AUTO' },
];

const DEMO_RIDES = [
  {
    id: 'demo_ride_01',
    hostIdx: 0,
    pickup: 'Koramangala, Bengaluru',
    dest: 'Kempegowda International Airport (BLR)',
    meeting: 'Sony World Signal',
    dayOffset: 1,
    time: '17:00',
    vehicle: 'MINI',
    model: 'Maruti Swift',
    seats: 3,
    price: 250,
    desc: 'Evening ride to BLR Airport via Bellary Rd. AC car, room for one cabin bag per person.',
  },
  {
    id: 'demo_ride_02',
    hostIdx: 1,
    pickup: 'Indiranagar, Bengaluru',
    dest: 'Whitefield (ITPL), Bengaluru',
    meeting: 'Indiranagar Metro Exit A',
    dayOffset: 1,
    time: '09:00',
    vehicle: 'SEDAN',
    model: 'Honda Amaze',
    seats: 3,
    price: 120,
    desc: 'Daily morning office commute to ITPL Whitefield. Punctual departure.',
  },
  {
    id: 'demo_ride_03',
    hostIdx: 2,
    pickup: 'Electronic City Phase 1, Bengaluru',
    dest: 'KSR Bengaluru Railway Station (Majestic)',
    meeting: 'Infosys Gate 1 Bus Bay',
    dayOffset: 2,
    time: '16:30',
    vehicle: 'SUV',
    model: 'Toyota Innova',
    seats: 4,
    price: 180,
    desc: 'Heading to Majestic Station for the evening train. Space for luggage.',
  },
  {
    id: 'demo_ride_04',
    hostIdx: 3,
    pickup: 'MG Road, Bengaluru',
    dest: 'Kempegowda International Airport (BLR)',
    meeting: 'MG Road Metro Gate',
    dayOffset: 2,
    time: '06:30',
    vehicle: 'MINI',
    model: 'Hyundai i20',
    seats: 2,
    price: 260,
    desc: 'Early morning airport drop via Hebbal Flyover.',
  },
  {
    id: 'demo_ride_05',
    hostIdx: 0,
    pickup: 'HITEC City, Hyderabad',
    dest: 'Rajiv Gandhi Intl Airport (HYD)',
    meeting: 'Cyber Towers',
    dayOffset: 2,
    time: '18:00',
    vehicle: 'SEDAN',
    model: 'Honda City',
    seats: 3,
    price: 240,
    desc: 'Direct ORR ride to Shamshabad Airport. Smooth evening drive.',
  },
  {
    id: 'demo_ride_06',
    hostIdx: 4,
    pickup: 'Bandra Kurla Complex (BKC), Mumbai',
    dest: 'Chhatrapati Shivaji Airport (BOM)',
    meeting: 'One BKC Lobby',
    dayOffset: 1,
    time: '18:30',
    vehicle: 'MINI',
    model: 'Maruti Baleno',
    seats: 2,
    price: 140,
    desc: 'Evening ride to Mumbai T2 Airport. Splitting fuel & toll.',
  },
  {
    id: 'demo_ride_07',
    hostIdx: 1,
    pickup: 'Connaught Place, New Delhi',
    dest: 'CyberHub, Gurugram',
    meeting: 'Rajiv Chowk Gate 6',
    dayOffset: 3,
    time: '09:30',
    vehicle: 'SEDAN',
    model: 'Hyundai Verna',
    seats: 3,
    price: 180,
    desc: 'Morning ride toward Gurugram CyberHub.',
  },
  {
    id: 'demo_ride_08',
    hostIdx: 2,
    pickup: 'VIT-AP University, Amaravati',
    dest: 'Vijayawada Railway Station',
    meeting: 'Rock Plaza',
    dayOffset: 3,
    time: '17:00',
    vehicle: 'SUV',
    model: 'Toyota Innova',
    seats: 4,
    price: 150,
    desc: 'Campus weekend ride to Vijayawada Junction.',
  },
];

async function main() {
  const sa = loadSa();
  if (!sa) {
    console.error(
      'Missing Firebase Admin credentials. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.'
    );
    process.exit(1);
  }

  initializeApp({ credential: cert(sa), projectId: sa.projectId });
  const db = getFirestore();
  const now = new Date().toISOString();

  for (const h of DEMO_HOSTS) {
    await db.collection('users').doc(h.uid).set({
      uid: h.uid,
      fullName: h.fullName,
      email: h.email,
      accountType: 'HOST',
      preferredVehicle: h.vehicle,
      isDemoAccount: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const r of DEMO_RIDES) {
    const host = DEMO_HOSTS[r.hostIdx];
    await db.collection('rides').doc(r.id).set({
      rideId: r.id,
      hostId: host.uid,
      hostName: host.fullName,
      rideType: 'SHARED',
      pickupLocation: r.pickup,
      pickupCoordinates: resolveLocationCoordinates(r.pickup),
      destinationLocation: r.dest,
      destinationCoordinates: resolveLocationCoordinates(r.dest),
      meetingPoint: r.meeting,
      pickupInstructions: 'Please arrive 5 minutes early.',
      departureDate: addDaysIST(r.dayOffset),
      departureTime: r.time,
      vehicleType: r.vehicle,
      vehicleModel: r.model,
      availableSeats: r.seats,
      totalSeats: r.seats,
      pricingType: 'FIXED',
      pricePerSeat: r.price,
      pricePerSeatPaise: rupeesToPaise(r.price),
      description: r.desc,
      status: 'PUBLISHED',
      source: 'WEBSITE',
      createdAt: now,
      updatedAt: now,
    });
  }

  console.log(`Seeded ${DEMO_HOSTS.length} demo hosts and ${DEMO_RIDES.length} published shared rides.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
