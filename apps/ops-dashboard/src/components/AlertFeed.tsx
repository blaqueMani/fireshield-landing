'use client';

import type { FireAlert } from '@/types';
import { clsx } from 'clsx';

const STATUS_COLOURS: Record<string, string> = {
  NEW: 'bg-red-600 text-white',
  PROCESSING: 'bg-orange-500 text-white',
  MATCHED: 'bg-yellow-500 text-black',
  DISPATCHED: 'bg-blue-500 text-white',
  RESOLVED: 'bg-green-600 text-white',
  FALSE_POSITIVE: 'bg-gray-600 text-white',
};

function timeAgo(iso: string): string {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}

export default function AlertFeed({ alerts }: { alerts: FireAlert[] }) {
  const active = alerts.filter((a) => a.status !== 'RESOLVED' && a.status !== 'FALSE_POSITIVE');

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-200 uppercase tracking-wide">Fire Alerts</h2>
        <span className="text-xs bg-red-600 text-white rounded-full px-2 py-0.5 font-bold">
          {active.length} active
        </span>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-gray-800">
        {alerts.length === 0 && (
          <p className="text-gray-500 text-xs p-3">No active alerts</p>
        )}
        {alerts.map((alert) => (
          <div key={alert.id} className="px-3 py-2 hover:bg-gray-800 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-orange-400">🔥</span>
                  <span className="text-xs font-medium text-gray-200 truncate">
                    {alert.source}
                  </span>
                  {alert.confidencePct != null && (
                    <span className="text-xs text-gray-400">{alert.confidencePct}%</span>
                  )}
                </div>
                <p className="text-xs text-gray-400">
                  {alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}
                  {alert.frp != null ? ` · ${alert.frp.toFixed(1)} MW` : ''}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span
                  className={clsx(
                    'text-xs rounded px-1.5 py-0.5 font-medium',
                    STATUS_COLOURS[alert.status] ?? 'bg-gray-700 text-gray-200',
                  )}
                >
                  {alert.status}
                </span>
                <span className="text-xs text-gray-500">{timeAgo(alert.acqDatetime)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
