'use client';

import { useEffect, useRef, useState } from 'react';
import type { DroneState } from '@/types';

interface SsePayload {
  drones: DroneState[];
  ts: string;
}

export function useSseFleet(baseUrl: string) {
  const [drones, setDrones] = useState<DroneState[]>([]);
  const [connected, setConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const url = `${baseUrl}/telemetry/stream`;
    const es = new EventSource(url);
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (event) => {
      try {
        const payload: SsePayload = JSON.parse(event.data as string);
        setDrones(payload.drones ?? []);
      } catch {
        // malformed frame — ignore
      }
    };

    es.onerror = () => {
      setConnected(false);
      // EventSource auto-reconnects — no manual retry needed
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [baseUrl]);

  return { drones, connected };
}
