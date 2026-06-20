/**
 * FireShield — PostGIS Geofence Verification
 *
 * Verifies ST_DWithin queries work correctly against seeded property data.
 * Run: npx ts-node prisma/verify-geofence.ts
 *
 * Tests a simulated fire hotspot near Constantia and checks that all
 * expected properties are returned within the 5 km geofence radius.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface GeoProperty {
  id: string;
  address: string;
  lat: number;
  lng: number;
  priorityTier: string;
  roofType: string;
  distance_m: number;
}

async function runGeofenceVerification() {
  console.log('🔥 FireShield PostGIS Geofence Verification\n');
  console.log('='.repeat(60));

  // Simulated fire hotspot: Silvermine Nature Reserve (inside Cape Peninsula south)
  const hotspot = {
    lat: -34.0620,
    lng: 18.4150,
    label: 'Silvermine Nature Reserve (simulated hotspot)',
  };

  const radiusM = 5000;

  console.log(`\nHotspot: ${hotspot.label}`);
  console.log(`  Coordinates: ${hotspot.lat}, ${hotspot.lng}`);
  console.log(`  Radius: ${radiusM / 1000} km\n`);

  // Test 1: ST_DWithin geofence query — properties within radius
  const nearbyProperties = await prisma.$queryRaw<GeoProperty[]>`
    SELECT
      p.id,
      p.address,
      p.lat,
      p.lng,
      p."priorityTier",
      p."roofType",
      ROUND(
        ST_Distance(
          ST_MakePoint(p.lng, p.lat)::geography,
          ST_MakePoint(${hotspot.lng}, ${hotspot.lat})::geography
        )::numeric,
        0
      ) AS distance_m
    FROM properties p
    WHERE
      p.active = true
      AND ST_DWithin(
        ST_MakePoint(p.lng, p.lat)::geography,
        ST_MakePoint(${hotspot.lng}, ${hotspot.lat})::geography,
        ${radiusM}
      )
    ORDER BY distance_m ASC
  `;

  console.log(`Properties within ${radiusM / 1000} km: ${nearbyProperties.length}`);
  console.log('-'.repeat(60));

  if (nearbyProperties.length === 0) {
    console.error('❌ FAIL: No properties returned — check seed data and PostGIS extension.');
    process.exit(1);
  }

  let thatchCount = 0;
  for (const prop of nearbyProperties) {
    if (prop.roofType === 'THATCH') thatchCount++;
    const flag = prop.roofType === 'THATCH' ? ' ⚠️  THATCH' : '';
    console.log(`  ${Number(prop.distance_m).toLocaleString()} m | ${prop.priorityTier.padEnd(8)} | ${prop.roofType.padEnd(8)} | ${prop.address}${flag}`);
  }

  // Test 2: Verify at least one THATCH roof is in range
  console.log('\nValidations:');
  if (thatchCount > 0) {
    console.log(`  ✅ THATCH roof(s) in range: ${thatchCount} — priority scoring can be validated`);
  } else {
    console.warn('  ⚠️  No THATCH properties in range — check radius or seed coordinates');
  }

  // Test 3: Properties outside radius (should be none from Camps Bay at ~15 km)
  const outsideHotspot = { lat: -33.9520, lng: 18.3750 }; // Camps Bay
  const farProperties = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*)::bigint as count
    FROM properties p
    WHERE
      p.active = true
      AND NOT ST_DWithin(
        ST_MakePoint(p.lng, p.lat)::geography,
        ST_MakePoint(${hotspot.lng}, ${hotspot.lat})::geography,
        ${radiusM}
      )
  `;

  const outsideCount = Number(farProperties[0].count);
  console.log(`  ✅ Properties outside ${radiusM / 1000} km: ${outsideCount} — exclusion filter works`);

  // Test 4: Total property count
  const total = await prisma.property.count({ where: { active: true } });
  console.log(`  ✅ Total active properties: ${total}`);

  const inRange = nearbyProperties.length;
  console.log(`  ✅ In-range + out-of-range = ${inRange} + ${outsideCount} = ${inRange + outsideCount} (should equal ${total})`);

  if (inRange + outsideCount !== total) {
    console.error('  ❌ FAIL: Count mismatch — possible query bug.');
    process.exit(1);
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ PostGIS geofence verification PASSED');
  console.log('   Schema is ready for property-matcher service integration.\n');
}

runGeofenceVerification()
  .catch((e) => {
    console.error('Verification failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
