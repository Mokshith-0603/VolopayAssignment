'use client';

import React, { useEffect, useRef } from 'react';
import { Coordinates } from '@/types';
import 'leaflet/dist/leaflet.css';

interface RouteMapProps {
  pickup?: Coordinates | null;
  destination?: Coordinates | null;
  pickupLabel?: string;
  destinationLabel?: string;
  geometry?: [number, number][];
  height?: string;
}

export default function RouteMap({
  pickup,
  destination,
  pickupLabel = 'Pickup',
  destinationLabel = 'Destination',
  geometry,
  height = '280px',
}: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderMap() {
      if (!containerRef.current) return;
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const defaultCenter: [number, number] = pickup
        ? [pickup.lat, pickup.lng]
        : [12.9716, 77.5946];

      const map = L.map(containerRef.current, {
        scrollWheelZoom: false,
      }).setView(defaultCenter, 12);
      mapRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      const boundsPoints: [number, number][] = [];

      if (pickup) {
        const icon = L.divIcon({
          className: 'custom-pickup-pin',
          html: `<div style="width:16px;height:16px;border-radius:9999px;background:#FF6B00;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker([pickup.lat, pickup.lng], { icon }).addTo(map).bindPopup(pickupLabel);
        boundsPoints.push([pickup.lat, pickup.lng]);
      }

      if (destination) {
        const icon = L.divIcon({
          className: 'custom-dest-pin',
          html: `<div style="width:16px;height:16px;border-radius:4px;background:#081521;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });
        L.marker([destination.lat, destination.lng], { icon }).addTo(map).bindPopup(destinationLabel);
        boundsPoints.push([destination.lat, destination.lng]);
      }

      if (geometry && geometry.length > 1) {
        L.polyline(geometry, {
          color: '#FF6B00',
          weight: 4,
          opacity: 0.9,
        }).addTo(map);
        boundsPoints.push(...geometry);
      } else if (pickup && destination) {
        L.polyline(
          [
            [pickup.lat, pickup.lng],
            [destination.lat, destination.lng],
          ],
          {
            color: '#FF6B00',
            weight: 3,
            opacity: 0.75,
            dashArray: '6 8',
          }
        ).addTo(map);
      }

      if (boundsPoints.length >= 2) {
        map.fitBounds(boundsPoints, { padding: [36, 36] });
      }
    }

    renderMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [pickup, destination, pickupLabel, destinationLabel, geometry]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-2xl overflow-hidden border border-surface-border dark:border-brand-dark-border z-0"
    />
  );
}
