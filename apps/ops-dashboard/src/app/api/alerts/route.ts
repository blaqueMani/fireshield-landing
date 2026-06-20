import { NextResponse } from 'next/server';

const DISPATCH_URL = process.env.NEXT_PUBLIC_DISPATCH_URL ?? 'http://localhost:3003';

export async function GET() {
  try {
    const res = await fetch(`${DISPATCH_URL}/api/alerts?limit=20`, {
      next: { revalidate: 0 },
    });
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    // Return mock data when dispatch-engine is unavailable
    return NextResponse.json({ alerts: MOCK_ALERTS });
  }
}

const MOCK_ALERTS = [
  {
    id: 'alert-mock-1',
    source: 'NASA_FIRMS',
    lat: -34.0397,
    lng: 18.4097,
    confidencePct: 87,
    frp: 12.4,
    acqDatetime: new Date(Date.now() - 300_000).toISOString(),
    status: 'DISPATCHED',
    createdAt: new Date(Date.now() - 300_000).toISOString(),
  },
  {
    id: 'alert-mock-2',
    source: 'SAWS',
    lat: -34.0897,
    lng: 18.3597,
    confidencePct: 72,
    frp: 5.2,
    acqDatetime: new Date(Date.now() - 1_200_000).toISOString(),
    status: 'MATCHED',
    createdAt: new Date(Date.now() - 1_200_000).toISOString(),
  },
];
