import { NextResponse } from 'next/server';

const DISPATCH_URL = process.env.NEXT_PUBLIC_DISPATCH_URL ?? 'http://localhost:3003';

export async function GET() {
  try {
    const res = await fetch(`${DISPATCH_URL}/api/dispatch-orders?limit=20`, {
      next: { revalidate: 0 },
    });
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ orders: MOCK_DISPATCH_ORDERS });
  }
}

const MOCK_DISPATCH_ORDERS = [
  {
    id: 'order-mock-1',
    status: 'EN_ROUTE',
    createdAt: new Date(Date.now() - 180_000).toISOString(),
    crewId: 'crew-1',
    propertyAlert: {
      property: {
        address: '12 Wynberg Hill, Wynberg',
        lat: -34.0167,
        lng: 18.4297,
        priorityTier: 'CRITICAL',
      },
      alert: { lat: -34.0397, lng: 18.4097, source: 'NASA_FIRMS', confidencePct: 87 },
    },
  },
  {
    id: 'order-mock-2',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 900_000).toISOString(),
    crewId: 'crew-2',
    propertyAlert: {
      property: {
        address: '45 Kalk Bay Rd, Kalk Bay',
        lat: -34.1267,
        lng: 18.4397,
        priorityTier: 'HIGH',
      },
      alert: { lat: -34.0897, lng: 18.3597, source: 'SAWS', confidencePct: 72 },
    },
  },
  {
    id: 'order-mock-3',
    status: 'COMPLETE',
    createdAt: new Date(Date.now() - 7_200_000).toISOString(),
    crewId: 'crew-1',
    propertyAlert: {
      property: {
        address: '7 Constantia Valley Rd',
        lat: -34.0567,
        lng: 18.3897,
        priorityTier: 'HIGH',
      },
      alert: { lat: -34.0567, lng: 18.3897, source: 'NASA_FIRMS', confidencePct: 91 },
    },
  },
];
