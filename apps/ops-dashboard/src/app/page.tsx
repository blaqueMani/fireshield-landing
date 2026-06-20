'use client';

import dynamic from 'next/dynamic';
import { useSseFleet } from '@/hooks/useSseFleet';
import { usePoll } from '@/hooks/usePoll';
import AlertFeed from '@/components/AlertFeed';
import FleetStatus from '@/components/FleetStatus';
import DispatchLog from '@/components/DispatchLog';
import type { FireAlert, Property, DispatchOrder } from '@/types';

// Mapbox must be client-only — lazy load with no SSR
const Map = dynamic(() => import('@/components/Map'), { ssr: false });

const TELEMETRY_URL = process.env.NEXT_PUBLIC_TELEMETRY_URL ?? 'http://localhost:3004';
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

async function fetchAlerts(): Promise<FireAlert[]> {
  const res = await fetch('/api/alerts');
  const data = (await res.json()) as { alerts: FireAlert[] };
  return data.alerts ?? [];
}

async function fetchProperties(): Promise<Property[]> {
  const res = await fetch('/api/properties');
  const data = (await res.json()) as { properties: Property[] };
  return data.properties ?? [];
}

async function fetchDispatchOrders(): Promise<DispatchOrder[]> {
  const res = await fetch('/api/dispatch-orders');
  const data = (await res.json()) as { orders: DispatchOrder[] };
  return data.orders ?? [];
}

export default function DashboardPage() {
  const { drones, connected } = useSseFleet(TELEMETRY_URL);

  const { data: alerts } = usePoll<FireAlert[]>(fetchAlerts, 15_000, []);
  const { data: properties } = usePoll<Property[]>(fetchProperties, 60_000, []);
  const { data: dispatchOrders } = usePoll<DispatchOrder[]>(fetchDispatchOrders, 10_000, []);

  const activeAlerts = alerts.filter(
    (a) => a.status !== 'RESOLVED' && a.status !== 'FALSE_POSITIVE',
  );

  return (
    <div className="flex flex-col h-full bg-[#0f1117]">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2.5 bg-gray-900 border-b border-gray-800 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-orange-400 text-xl">🛡️</span>
          <span className="font-bold text-white tracking-wide text-sm">FireShield Ops</span>
          <span className="text-gray-600 text-xs hidden sm:block">Dispatch Operations Centre</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-gray-400">
          {activeAlerts.length > 0 && (
            <span className="flex items-center gap-1 text-red-400 font-semibold animate-pulse">
              <span>🔥</span>
              {activeAlerts.length} active {activeAlerts.length === 1 ? 'alert' : 'alerts'}
            </span>
          )}
          <span className="hidden md:block">
            {drones.filter((d) => d.status !== 'OFFLINE').length}/{drones.length} drones online
          </span>
          <span className="text-gray-600 hidden md:block">
            {new Date().toLocaleDateString('en-ZA', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Map — takes up 2/3 width on desktop, full width on mobile */}
        <main className="flex-1 relative">
          <Map
            drones={drones}
            alerts={alerts}
            properties={properties}
            dispatchOrders={dispatchOrders}
            mapboxToken={MAPBOX_TOKEN}
          />
          {!MAPBOX_TOKEN && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 pointer-events-none">
              <p className="text-gray-400 text-sm bg-gray-800 rounded px-4 py-2">
                Set <code className="text-orange-300">NEXT_PUBLIC_MAPBOX_TOKEN</code> to enable map
              </p>
            </div>
          )}
        </main>

        {/* Side panels */}
        <aside className="w-72 lg:w-80 flex flex-col border-l border-gray-800 bg-gray-900 overflow-hidden shrink-0">
          {/* Alert feed — top 40% */}
          <div className="flex-none" style={{ height: '35%', borderBottom: '1px solid #1f2937' }}>
            <AlertFeed alerts={alerts} />
          </div>

          {/* Fleet status — middle 35% */}
          <div className="flex-none" style={{ height: '35%', borderBottom: '1px solid #1f2937' }}>
            <FleetStatus drones={drones} connected={connected} />
          </div>

          {/* Dispatch log — bottom 30% */}
          <div className="flex-1 overflow-hidden">
            <DispatchLog orders={dispatchOrders} />
          </div>
        </aside>
      </div>

      {/* Legend strip */}
      <footer className="flex items-center gap-6 px-4 py-1.5 bg-gray-900 border-t border-gray-800 shrink-0 text-xs text-gray-500">
        <LegendItem colour="#ef4444" label="Critical" />
        <LegendItem colour="#f97316" label="High" />
        <LegendItem colour="#3b82f6" label="Standard" />
        <LegendItem colour="#6b7280" label="Low" />
        <span className="mx-2 text-gray-700">|</span>
        <LegendItem colour="#ef4444" label="Fire" pulse />
        <LegendItem colour="#22d3ee" label="Drone" />
      </footer>
    </div>
  );
}

function LegendItem({
  colour,
  label,
  pulse = false,
}: {
  colour: string;
  label: string;
  pulse?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={pulse ? 'animate-pulse' : ''}
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: colour,
        }}
      />
      <span>{label}</span>
    </div>
  );
}
