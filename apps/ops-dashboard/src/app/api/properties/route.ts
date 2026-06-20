import { NextResponse } from 'next/server';

const DISPATCH_URL = process.env.NEXT_PUBLIC_DISPATCH_URL ?? 'http://localhost:3003';

export async function GET() {
  try {
    const res = await fetch(`${DISPATCH_URL}/api/properties?limit=200`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ properties: MOCK_PROPERTIES });
  }
}

const MOCK_PROPERTIES = [
  {
    id: 'prop-1',
    address: '12 Wynberg Hill, Wynberg',
    lat: -34.0167,
    lng: 18.4297,
    priorityTier: 'CRITICAL',
    roofType: 'THATCH',
    client: { name: 'Hollard Insurance' },
  },
  {
    id: 'prop-2',
    address: '45 Kalk Bay Rd, Kalk Bay',
    lat: -34.1267,
    lng: 18.4397,
    priorityTier: 'HIGH',
    roofType: 'TIMBER',
    client: { name: 'Old Mutual' },
  },
  {
    id: 'prop-3',
    address: '7 Constantia Valley Rd',
    lat: -34.0567,
    lng: 18.3897,
    priorityTier: 'HIGH',
    roofType: 'THATCH',
    client: { name: 'Discovery Insure' },
  },
  {
    id: 'prop-4',
    address: '23 Hout Bay Main Rd',
    lat: -34.0397,
    lng: 18.3597,
    priorityTier: 'STANDARD',
    roofType: 'TILE',
    client: { name: 'Santam' },
  },
  {
    id: 'prop-5',
    address: '88 Tokai Rd, Tokai',
    lat: -34.0697,
    lng: 18.4697,
    priorityTier: 'STANDARD',
    roofType: 'CONCRETE',
    client: { name: 'Santam' },
  },
];
