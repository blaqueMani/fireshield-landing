/**
 * FireShield Dispatch AI — Development Seed
 *
 * Seeds test properties for the Cape Peninsula South pilot zone.
 * Run: npx prisma db seed
 *
 * Requires DATABASE_URL to be set (see .env.example).
 */

import { PrismaClient, PriorityTier, RoofType } from '@prisma/client';

const prisma = new PrismaClient();

interface PropertySeed {
  address: string;
  lat: number;
  lng: number;
  priorityTier: PriorityTier;
  roofType: RoofType;
  areaM2: number;
}

const TEST_PROPERTIES: PropertySeed[] = [
  // Constantia — high-risk fynbos interface, mix of thatch and tile
  {
    address: '14 Brommersvlei Road, Constantia, Cape Town, 7806',
    lat: -34.0218,
    lng: 18.4181,
    priorityTier: PriorityTier.CRITICAL,
    roofType: RoofType.THATCH,
    areaM2: 620,
  },
  {
    address: '7 Sillery Avenue, Constantia, Cape Town, 7806',
    lat: -34.0295,
    lng: 18.4252,
    priorityTier: PriorityTier.HIGH,
    roofType: RoofType.TILE,
    areaM2: 410,
  },
  {
    address: '32 Constantia Main Road, Constantia, Cape Town, 7806',
    lat: -34.0241,
    lng: 18.4327,
    priorityTier: PriorityTier.STANDARD,
    roofType: RoofType.TILE,
    areaM2: 280,
  },

  // Tokai — adjacent to Tokai Forest, thatch risk zone
  {
    address: '5 Orpen Road, Tokai, Cape Town, 7945',
    lat: -34.0592,
    lng: 18.4328,
    priorityTier: PriorityTier.HIGH,
    roofType: RoofType.THATCH,
    areaM2: 520,
  },
  {
    address: '18 Tokai Road, Tokai, Cape Town, 7945',
    lat: -34.0615,
    lng: 18.4291,
    priorityTier: PriorityTier.STANDARD,
    roofType: RoofType.TILE,
    areaM2: 310,
  },

  // Hout Bay — mountain-valley fire corridor
  {
    address: '3 Main Road, Hout Bay, Cape Town, 7806',
    lat: -34.0462,
    lng: 18.3621,
    priorityTier: PriorityTier.CRITICAL,
    roofType: RoofType.THATCH,
    areaM2: 740,
  },
  {
    address: '21 Valley Road, Hout Bay, Cape Town, 7806',
    lat: -34.0501,
    lng: 18.3589,
    priorityTier: PriorityTier.HIGH,
    roofType: RoofType.TIMBER,
    areaM2: 390,
  },

  // Camps Bay — steep Atlantic-facing slopes, extreme wind exposure
  {
    address: '45 Victoria Road, Camps Bay, Cape Town, 8005',
    lat: -33.9518,
    lng: 18.3742,
    priorityTier: PriorityTier.HIGH,
    roofType: RoofType.TILE,
    areaM2: 350,
  },
  {
    address: '12 Theresa Avenue, Camps Bay, Cape Town, 8005',
    lat: -33.9487,
    lng: 18.3779,
    priorityTier: PriorityTier.STANDARD,
    roofType: RoofType.CONCRETE,
    areaM2: 260,
  },
  {
    address: '8 Glen Crescent, Camps Bay, Cape Town, 8005',
    lat: -33.9531,
    lng: 18.3718,
    priorityTier: PriorityTier.CRITICAL,
    roofType: RoofType.THATCH,
    areaM2: 680,
  },
];

async function main() {
  console.log('🌿 Seeding FireShield Cape Peninsula South pilot zone...\n');

  // Create a single client representing the pilot cohort
  const client = await prisma.client.upsert({
    where: { id: 'seed-client-cape-peninsula' },
    update: {},
    create: {
      id: 'seed-client-cape-peninsula',
      name: 'Cape Peninsula South Pilot Cohort',
      contactEmail: 'pilot@fireshieldsa.co.za',
      contactPhone: '+27 21 000 0000',
      active: true,
    },
  });

  console.log(`Client: ${client.name} (${client.id})`);

  // Seed properties
  let created = 0;
  for (const prop of TEST_PROPERTIES) {
    await prisma.property.upsert({
      where: {
        id: `seed-prop-${prop.address.slice(0, 20).replace(/\s/g, '-').toLowerCase()}`,
      },
      update: {},
      create: {
        id: `seed-prop-${prop.address.slice(0, 20).replace(/\s/g, '-').toLowerCase()}`,
        clientId: client.id,
        address: prop.address,
        lat: prop.lat,
        lng: prop.lng,
        priorityTier: prop.priorityTier,
        roofType: prop.roofType,
        areaM2: prop.areaM2,
        active: true,
      },
    });
    console.log(`  ✓ ${prop.address} [${prop.priorityTier} / ${prop.roofType}]`);
    created++;
  }

  // Seed a test crew
  await prisma.crew.upsert({
    where: { id: 'seed-crew-constantia' },
    update: {},
    create: {
      id: 'seed-crew-constantia',
      name: 'Crew Alpha — Southern Suburbs',
      phone: '+27 82 000 0001',
      active: true,
      homeLat: -34.0241,
      homeLng: 18.4327,
    },
  });
  console.log('\n  ✓ Crew Alpha seeded');

  // Seed a test drone
  await prisma.drone.upsert({
    where: { serialNumber: 'DJI-T50-ZA-001' },
    update: {},
    create: {
      id: 'seed-drone-001',
      serialNumber: 'DJI-T50-ZA-001',
      model: 'DJI Agras T50',
      active: true,
    },
  });
  console.log('  ✓ Drone DJI-T50-ZA-001 seeded');

  console.log(`\n✅ Seeded ${created} properties across 4 Cape Peninsula zones.\n`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
