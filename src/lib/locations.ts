import { Coordinates, PresetLocation } from '@/types';

export const DEFAULT_MATCH_RADIUS_KM = 3;

export const PRESET_LOCATIONS: PresetLocation[] = [
  // Bengaluru (featured hub)
  {
    id: 'blr-koramangala',
    name: 'Koramangala, Bengaluru',
    shortName: 'Koramangala',
    address: '80 Feet Road, 4th Block, Koramangala, Bengaluru, Karnataka 560034',
    city: 'Bengaluru',
    category: 'hub',
    coordinates: { lat: 12.9352, lng: 77.6245 },
  },
  {
    id: 'blr-indiranagar',
    name: 'Indiranagar, Bengaluru',
    shortName: 'Indiranagar',
    address: '100 Feet Road, Indiranagar Metro, Bengaluru, Karnataka 560038',
    city: 'Bengaluru',
    category: 'hub',
    coordinates: { lat: 12.9719, lng: 77.6412 },
  },
  {
    id: 'blr-airport',
    name: 'Kempegowda International Airport (BLR)',
    shortName: 'BLR Airport',
    address: 'Devanahalli, Bengaluru, Karnataka 560300',
    city: 'Bengaluru',
    category: 'airport',
    coordinates: { lat: 13.1986, lng: 77.7066 },
  },
  {
    id: 'blr-ksr',
    name: 'KSR Bengaluru Railway Station (Majestic)',
    shortName: 'Majestic Station',
    address: 'Platform Road, Gandhinagar, Bengaluru, Karnataka 560023',
    city: 'Bengaluru',
    category: 'station',
    coordinates: { lat: 12.9784, lng: 77.5692 },
  },
  {
    id: 'blr-ecity',
    name: 'Electronic City Phase 1, Bengaluru',
    shortName: 'Electronic City',
    address: 'Hosur Road, Electronic City, Bengaluru, Karnataka 560100',
    city: 'Bengaluru',
    category: 'hub',
    coordinates: { lat: 12.8456, lng: 77.6603 },
  },
  {
    id: 'blr-whitefield',
    name: 'Whitefield (ITPL), Bengaluru',
    shortName: 'Whitefield',
    address: 'ITPL Main Road, Whitefield, Bengaluru, Karnataka 560066',
    city: 'Bengaluru',
    category: 'hub',
    coordinates: { lat: 12.9698, lng: 77.75 },
  },
  {
    id: 'blr-mg-road',
    name: 'MG Road, Bengaluru',
    shortName: 'MG Road',
    address: 'Mahatma Gandhi Road, Ashok Nagar, Bengaluru, Karnataka 560001',
    city: 'Bengaluru',
    category: 'landmark',
    coordinates: { lat: 12.9756, lng: 77.6066 },
  },
  {
    id: 'blr-hebbal',
    name: 'Hebbal Flyover, Bengaluru',
    shortName: 'Hebbal',
    address: 'Bellary Road, Hebbal, Bengaluru, Karnataka 560024',
    city: 'Bengaluru',
    category: 'hub',
    coordinates: { lat: 13.0358, lng: 77.597 },
  },
  {
    id: 'blr-silk-board',
    name: 'Central Silk Board, Bengaluru',
    shortName: 'Silk Board',
    address: 'BTM Layout, Hosur Road Junction, Bengaluru, Karnataka 560068',
    city: 'Bengaluru',
    category: 'hub',
    coordinates: { lat: 12.9177, lng: 77.6238 },
  },

  // Hyderabad
  {
    id: 'hyd-hitech',
    name: 'HITEC City, Hyderabad',
    shortName: 'HITEC City',
    address: 'Madhapur, Hyderabad, Telangana 500081',
    city: 'Hyderabad',
    category: 'hub',
    coordinates: { lat: 17.4435, lng: 78.3772 },
  },
  {
    id: 'hyd-airport',
    name: 'Rajiv Gandhi Intl Airport (HYD)',
    shortName: 'HYD Airport',
    address: 'Shamshabad, Hyderabad, Telangana 500409',
    city: 'Hyderabad',
    category: 'airport',
    coordinates: { lat: 17.2403, lng: 78.4294 },
  },

  // Mumbai
  {
    id: 'bom-bkc',
    name: 'Bandra Kurla Complex (BKC), Mumbai',
    shortName: 'BKC Mumbai',
    address: 'Bandra East, Mumbai, Maharashtra 400051',
    city: 'Mumbai',
    category: 'hub',
    coordinates: { lat: 19.0653, lng: 72.8687 },
  },
  {
    id: 'bom-airport',
    name: 'Chhatrapati Shivaji Airport (BOM)',
    shortName: 'BOM Airport',
    address: 'Andheri East, Mumbai, Maharashtra 400099',
    city: 'Mumbai',
    category: 'airport',
    coordinates: { lat: 19.0896, lng: 72.8656 },
  },

  // Delhi NCR
  {
    id: 'del-cp',
    name: 'Connaught Place, New Delhi',
    shortName: 'Connaught Place',
    address: 'Rajiv Chowk, New Delhi, Delhi 110001',
    city: 'New Delhi',
    category: 'hub',
    coordinates: { lat: 28.6315, lng: 77.2167 },
  },
  {
    id: 'del-airport',
    name: 'Indira Gandhi Intl Airport (DEL)',
    shortName: 'DEL Airport',
    address: 'Terminal 3, New Delhi, Delhi 110037',
    city: 'New Delhi',
    category: 'airport',
    coordinates: { lat: 28.5562, lng: 77.1 },
  },
  {
    id: 'del-gurgaon',
    name: 'CyberHub, Gurugram',
    shortName: 'Gurugram CyberHub',
    address: 'DLF Phase 2, Gurugram, Haryana 122002',
    city: 'Gurugram',
    category: 'hub',
    coordinates: { lat: 28.495, lng: 77.0895 },
  },

  // Chennai
  {
    id: 'maa-central',
    name: 'MGR Chennai Central Station',
    shortName: 'Chennai Central',
    address: 'Kannappar Thidal, Chennai, Tamil Nadu 600003',
    city: 'Chennai',
    category: 'station',
    coordinates: { lat: 13.0827, lng: 80.2755 },
  },
  {
    id: 'maa-airport',
    name: 'Chennai International Airport (MAA)',
    shortName: 'MAA Airport',
    address: 'Meenambakkam, Chennai, Tamil Nadu 600027',
    city: 'Chennai',
    category: 'airport',
    coordinates: { lat: 12.9941, lng: 80.1709 },
  },

  // Pune
  {
    id: 'pnq-hinjewadi',
    name: 'Hinjewadi IT Park, Pune',
    shortName: 'Hinjewadi',
    address: 'Rajiv Gandhi Infotech Park, Pune, Maharashtra 411057',
    city: 'Pune',
    category: 'hub',
    coordinates: { lat: 18.5913, lng: 73.7389 },
  },
  {
    id: 'pnq-station',
    name: 'Pune Junction Railway Station',
    shortName: 'Pune Station',
    address: 'Agarkar Nagar, Pune, Maharashtra 411001',
    city: 'Pune',
    category: 'station',
    coordinates: { lat: 18.5289, lng: 73.8744 },
  },

  // Kolkata
  {
    id: 'ccu-howrah',
    name: 'Howrah Junction, Kolkata',
    shortName: 'Howrah Station',
    address: 'Howrah Railway Station, Kolkata, West Bengal 711101',
    city: 'Kolkata',
    category: 'station',
    coordinates: { lat: 22.5839, lng: 88.3426 },
  },

  // Amaravati / Vijayawada / Guntur (supported across India)
  {
    id: 'vit-ap',
    name: 'VIT-AP University, Amaravati',
    shortName: 'VIT-AP',
    address: 'Inavolu, Amaravati, Andhra Pradesh 522237',
    city: 'Amaravati',
    category: 'campus',
    coordinates: { lat: 16.4969, lng: 80.4992 },
  },
  {
    id: 'vja-railway',
    name: 'Vijayawada Railway Station',
    shortName: 'Vijayawada Station',
    address: 'Tarapet, Vijayawada Junction, Andhra Pradesh 520001',
    city: 'Vijayawada',
    category: 'station',
    coordinates: { lat: 16.5186, lng: 80.6199 },
  },
  {
    id: 'vja-airport',
    name: 'Vijayawada Airport',
    shortName: 'VGA Airport',
    address: 'Gannavaram, NH-16, Vijayawada, Andhra Pradesh 521102',
    city: 'Vijayawada',
    category: 'airport',
    coordinates: { lat: 16.5304, lng: 80.7968 },
  },
  {
    id: 'guntur-railway',
    name: 'Guntur Railway Station',
    shortName: 'Guntur Station',
    address: 'Arundelpet, Guntur Junction, Andhra Pradesh 522002',
    city: 'Guntur',
    category: 'station',
    coordinates: { lat: 16.3008, lng: 80.4428 },
  },
];

export const QUICK_DESTINATIONS = [
  { label: 'BLR Airport', query: 'Kempegowda International Airport (BLR)', icon: 'Plane' },
  { label: 'Majestic Station', query: 'KSR Bengaluru Railway Station (Majestic)', icon: 'Train' },
  { label: 'Koramangala', query: 'Koramangala, Bengaluru', icon: 'Building2' },
  { label: 'Whitefield', query: 'Whitefield (ITPL), Bengaluru', icon: 'MapPin' },
  { label: 'Electronic City', query: 'Electronic City Phase 1, Bengaluru', icon: 'MapPin' },
  { label: 'Hyderabad', query: 'HITEC City, Hyderabad', icon: 'Building2' },
  { label: 'Mumbai', query: 'Bandra Kurla Complex (BKC), Mumbai', icon: 'Building2' },
];

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function searchPresetLocations(query: string, limit = 6): PresetLocation[] {
  const q = query.trim().toLowerCase();
  if (!q) return PRESET_LOCATIONS.slice(0, limit);
  const scored = PRESET_LOCATIONS.map((loc) => {
    const haystack = `${loc.name} ${loc.shortName} ${loc.address} ${loc.city}`.toLowerCase();
    let score = 0;
    if (loc.name.toLowerCase().startsWith(q)) score += 10;
    else if (loc.shortName.toLowerCase().startsWith(q)) score += 8;
    else if (loc.city.toLowerCase().startsWith(q)) score += 7;
    else if (haystack.includes(q)) score += 5;
    else {
      const tokens = q.split(/\s+/).filter(Boolean);
      const matched = tokens.filter((t) => haystack.includes(t)).length;
      if (matched > 0) score += matched * 2;
    }
    return { loc, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.loc);
}

export function resolveLocationCoordinates(name: string): Coordinates | null {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  const exact = PRESET_LOCATIONS.find(
    (l) => l.name.toLowerCase() === q || l.shortName.toLowerCase() === q
  );
  if (exact) return exact.coordinates;
  const matches = searchPresetLocations(name, 1);
  return matches.length > 0 ? matches[0].coordinates : null;
}

export function matchesLocationQuery(
  locationText: string,
  locationCoords: Coordinates | null | undefined,
  queryText: string,
  queryCoords?: Coordinates | null,
  radiusKm = DEFAULT_MATCH_RADIUS_KM
): boolean {
  const q = queryText.trim().toLowerCase();
  if (!q) return true;
  const loc = locationText.toLowerCase();
  if (loc.includes(q) || q.includes(loc)) return true;

  const stopWords = new Set(['the', 'of', 'in', 'to', 'and', 'at', 'near', 'from']);
  const qTokens = q.split(/[\s,.-]+/).filter((t) => t.length >= 3 && !stopWords.has(t));
  if (qTokens.length > 0 && qTokens.some((token) => loc.includes(token))) {
    return true;
  }

  const resolvedQueryCoords = queryCoords ?? resolveLocationCoordinates(queryText);
  const resolvedLocCoords = locationCoords ?? resolveLocationCoordinates(locationText);
  if (resolvedQueryCoords && resolvedLocCoords) {
    return haversineDistanceKm(resolvedQueryCoords, resolvedLocCoords) <= radiusKm;
  }
  return false;
}

/**
 * Fetch road route distance and duration from public OSRM routing server.
 * Falls back to a clearly marked road-factor estimate (1.28x great-circle) if offline/unavailable.
 */
export async function fetchRoadRoute(
  from: Coordinates,
  to: Coordinates
): Promise<{
  distanceKm: number;
  durationMinutes: number;
  geometry: [number, number][];
  source: 'OSRM_ROAD' | 'ESTIMATED_ROAD';
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route && typeof route.distance === 'number' && typeof route.duration === 'number') {
        const coords: [number, number][] = (route.geometry?.coordinates || []).map(
          ([lng, lat]: [number, number]) => [lat, lng]
        );
        return {
          distanceKm: Math.max(0.5, Math.round((route.distance / 1000) * 10) / 10),
          durationMinutes: Math.max(3, Math.round(route.duration / 60)),
          geometry: coords.length > 1 ? coords : [[from.lat, from.lng], [to.lat, to.lng]],
          source: 'OSRM_ROAD',
        };
      }
    }
  } catch {
    // Fall back to estimated road distance below
  }

  const straightKm = haversineDistanceKm(from, to);
  const estimatedRoadKm = Math.max(1, Math.round(straightKm * 1.28 * 10) / 10);
  const estimatedMinutes = Math.max(5, Math.round((estimatedRoadKm / 32) * 60));
  return {
    distanceKm: estimatedRoadKm,
    durationMinutes: estimatedMinutes,
    geometry: [
      [from.lat, from.lng],
      [to.lat, to.lng],
    ],
    source: 'ESTIMATED_ROAD',
  };
}
