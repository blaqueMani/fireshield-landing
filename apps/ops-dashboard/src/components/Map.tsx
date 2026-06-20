'use client';

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { DroneState, FireAlert, Property, DispatchOrder } from '@/types';

const TIER_COLOURS: Record<string, string> = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  STANDARD: '#3b82f6',
  LOW: '#6b7280',
};

const DRONE_STATUS_COLOURS: Record<string, string> = {
  IN_FLIGHT: '#22d3ee',
  IDLE: '#a3e635',
  RETURNING: '#facc15',
  CHARGING: '#818cf8',
  OFFLINE: '#6b7280',
};

interface MapProps {
  drones: DroneState[];
  alerts: FireAlert[];
  properties: Property[];
  dispatchOrders: DispatchOrder[];
  mapboxToken: string;
}

export default function Map({ drones, alerts, properties, dispatchOrders, mapboxToken }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Record<string, mapboxgl.Marker>>({});

  // Initialise map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapboxgl.accessToken = mapboxToken;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [18.4197, -34.0567],
      zoom: 11,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update drone markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const seen = new Set<string>();

    for (const drone of drones) {
      seen.add(drone.droneId);
      const el = document.createElement('div');
      el.className = 'drone-marker';
      el.style.cssText = `
        width:28px;height:28px;border-radius:50%;
        background:${DRONE_STATUS_COLOURS[drone.status] ?? '#fff'};
        border:2px solid #fff;display:flex;align-items:center;
        justify-content:center;font-size:14px;cursor:pointer;
      `;
      el.textContent = drone.status === 'IN_FLIGHT' ? '✈' : '🚁';

      const popup = new mapboxgl.Popup({ offset: 16, closeButton: false }).setHTML(`
        <div style="font-size:12px;color:#111">
          <strong>${drone.serialNumber}</strong><br/>
          ${drone.status} · ${drone.batteryPct}% bat<br/>
          Tank: ${drone.tankLevelL}L · Alt: ${drone.altitudeM.toFixed(0)}m
        </div>
      `);

      if (markersRef.current[drone.droneId]) {
        markersRef.current[drone.droneId].setLngLat([drone.lng, drone.lat]);
      } else {
        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([drone.lng, drone.lat])
          .setPopup(popup)
          .addTo(map);
        markersRef.current[drone.droneId] = marker;
      }
    }

    // Remove stale drone markers
    for (const id of Object.keys(markersRef.current)) {
      if (id.startsWith('drone-') && !seen.has(id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
      }
    }
  }, [drones]);

  // Update fire alert markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const alert of alerts) {
      const key = `alert-${alert.id}`;
      if (markersRef.current[key]) continue;

      const el = document.createElement('div');
      const intensity = (alert.confidencePct ?? 50) / 100;
      const size = 20 + intensity * 20;
      el.style.cssText = `
        width:${size}px;height:${size}px;border-radius:50%;
        background:rgba(239,68,68,${0.5 + intensity * 0.5});
        border:2px solid #ef4444;animation:pulse 1.5s infinite;
        cursor:pointer;
      `;

      const popup = new mapboxgl.Popup({ offset: 14, closeButton: false }).setHTML(`
        <div style="font-size:12px;color:#111">
          <strong>🔥 Fire Alert</strong><br/>
          Source: ${alert.source}<br/>
          Confidence: ${alert.confidencePct ?? '?'}%<br/>
          FRP: ${alert.frp?.toFixed(1) ?? '?'} MW<br/>
          Status: ${alert.status}
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([alert.lng, alert.lat])
        .setPopup(popup)
        .addTo(map);
      markersRef.current[key] = marker;
    }
  }, [alerts]);

  // Update property markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const prop of properties) {
      const key = `prop-${prop.id}`;
      if (markersRef.current[key]) continue;

      const el = document.createElement('div');
      const color = TIER_COLOURS[prop.priorityTier] ?? '#6b7280';
      el.style.cssText = `
        width:10px;height:10px;border-radius:2px;
        background:${color};border:1px solid #fff;cursor:pointer;opacity:0.85;
      `;

      const popup = new mapboxgl.Popup({ offset: 10, closeButton: false }).setHTML(`
        <div style="font-size:12px;color:#111">
          <strong>${prop.address}</strong><br/>
          ${prop.priorityTier} · ${prop.roofType}<br/>
          ${prop.client?.name ?? ''}
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([prop.lng, prop.lat])
        .setPopup(popup)
        .addTo(map);
      markersRef.current[key] = marker;
    }
  }, [properties]);

  // Highlight dispatch target properties
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeTargets = new Set(
      dispatchOrders
        .filter((o) => o.status === 'EN_ROUTE' || o.status === 'ON_SCENE')
        .map((o) => o.propertyAlert?.property?.address),
    );

    for (const [key, marker] of Object.entries(markersRef.current)) {
      if (!key.startsWith('prop-')) continue;
      const el = marker.getElement();
      if (activeTargets.size > 0) {
        el.style.boxShadow = activeTargets.has(el.title) ? '0 0 8px 3px #f97316' : '';
      }
    }
  }, [dispatchOrders]);

  return (
    <>
      <style>{`
        @keyframes pulse {
          0%,100% { transform: scale(1); opacity:0.9; }
          50% { transform: scale(1.3); opacity:0.6; }
        }
      `}</style>
      <div ref={containerRef} className="w-full h-full" />
    </>
  );
}
