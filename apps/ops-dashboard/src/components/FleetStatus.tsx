'use client';

import type { DroneState } from '@/types';
import { clsx } from 'clsx';

const STATUS_META: Record<string, { label: string; colour: string }> = {
  IN_FLIGHT: { label: 'In Flight', colour: 'text-cyan-400' },
  IDLE: { label: 'Idle', colour: 'text-lime-400' },
  RETURNING: { label: 'Returning', colour: 'text-yellow-400' },
  CHARGING: { label: 'Charging', colour: 'text-indigo-400' },
  OFFLINE: { label: 'Offline', colour: 'text-gray-500' },
};

function BatteryBar({ pct }: { pct: number }) {
  const colour =
    pct > 50 ? 'bg-green-500' : pct > 20 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-16 h-2 rounded bg-gray-700 overflow-hidden">
        <div className={clsx('h-full rounded', colour)} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-300 w-7 text-right">{pct}%</span>
    </div>
  );
}

function TankBar({ litres, max = 40 }: { litres: number; max?: number }) {
  const pct = Math.min((litres / max) * 100, 100);
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-16 h-2 rounded bg-gray-700 overflow-hidden">
        <div className="h-full rounded bg-blue-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-300 w-7 text-right">{litres}L</span>
    </div>
  );
}

export default function FleetStatus({
  drones,
  connected,
}: {
  drones: DroneState[];
  connected: boolean;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-200 uppercase tracking-wide">Fleet</h2>
        <span
          className={clsx(
            'text-xs rounded-full px-2 py-0.5 font-medium',
            connected ? 'bg-green-900 text-green-300' : 'bg-gray-800 text-gray-500',
          )}
        >
          {connected ? 'Live' : 'Connecting…'}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-gray-800">
        {drones.length === 0 && (
          <p className="text-gray-500 text-xs p-3">Waiting for telemetry…</p>
        )}
        {drones.map((drone) => {
          const meta = STATUS_META[drone.status] ?? { label: drone.status, colour: 'text-gray-400' };
          return (
            <div key={drone.droneId} className="px-3 py-2.5 hover:bg-gray-800 transition-colors">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-gray-200">{drone.serialNumber}</span>
                <span className={clsx('text-xs font-medium', meta.colour)}>{meta.label}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-gray-500">Battery</span>
                  <BatteryBar pct={drone.batteryPct} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-gray-500">Tank</span>
                  <TankBar litres={drone.tankLevelL} />
                </div>
              </div>
              {drone.altitudeM > 0 && (
                <p className="text-xs text-gray-500 mt-1">Alt: {drone.altitudeM.toFixed(0)}m</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
