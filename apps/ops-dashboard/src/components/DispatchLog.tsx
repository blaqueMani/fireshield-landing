'use client';

import type { DispatchOrder } from '@/types';
import { clsx } from 'clsx';

const STATUS_META: Record<string, { colour: string; label: string }> = {
  PENDING: { colour: 'bg-yellow-700 text-yellow-200', label: 'Pending' },
  ACKNOWLEDGED: { colour: 'bg-blue-800 text-blue-200', label: 'Acknowledged' },
  EN_ROUTE: { colour: 'bg-cyan-800 text-cyan-200', label: 'En Route' },
  ON_SCENE: { colour: 'bg-orange-700 text-orange-200', label: 'On Scene' },
  COMPLETE: { colour: 'bg-green-800 text-green-200', label: 'Complete' },
  ABORTED: { colour: 'bg-red-900 text-red-300', label: 'Aborted' },
};

const TIER_DOT: Record<string, string> = {
  CRITICAL: 'bg-red-500',
  HIGH: 'bg-orange-500',
  STANDARD: 'bg-blue-500',
  LOW: 'bg-gray-500',
};

function timeAgo(iso: string): string {
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return `${diffSec}s`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  return `${Math.floor(diffSec / 3600)}h`;
}

export default function DispatchLog({ orders }: { orders: DispatchOrder[] }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-gray-200 uppercase tracking-wide">
          Dispatch Log
        </h2>
        <span className="text-xs text-gray-500">{orders.length} orders</span>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-gray-800">
        {orders.length === 0 && (
          <p className="text-gray-500 text-xs p-3">No dispatch orders</p>
        )}
        {orders.map((order) => {
          const meta = STATUS_META[order.status] ?? { colour: 'bg-gray-700 text-gray-300', label: order.status };
          const prop = order.propertyAlert?.property;
          const alert = order.propertyAlert?.alert;
          return (
            <div key={order.id} className="px-3 py-2 hover:bg-gray-800 transition-colors">
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  {prop && (
                    <div
                      className={clsx(
                        'w-2 h-2 rounded-full shrink-0',
                        TIER_DOT[prop.priorityTier] ?? 'bg-gray-500',
                      )}
                    />
                  )}
                  <span className="text-xs font-medium text-gray-200 truncate">
                    {prop?.address ?? `Order ${order.id.slice(0, 8)}`}
                  </span>
                </div>
                <span
                  className={clsx('text-xs rounded px-1.5 py-0.5 shrink-0', meta.colour)}
                >
                  {meta.label}
                </span>
              </div>
              {alert && (
                <p className="text-xs text-gray-500">
                  🔥 {alert.source} · {alert.confidencePct ?? '?'}% conf
                  <span className="ml-2 text-gray-600">{timeAgo(order.createdAt)} ago</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
