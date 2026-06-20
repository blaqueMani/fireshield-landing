-- FireShield Dispatch AI — Initial Migration
-- Enables PostGIS and creates all schema tables

-- PostGIS extension (required for ST_DWithin geofence queries)
CREATE EXTENSION IF NOT EXISTS postgis;

-- ── Enums ──────────────────────────────────────────────────────────────────────

CREATE TYPE "PriorityTier" AS ENUM ('CRITICAL', 'HIGH', 'STANDARD', 'LOW');

CREATE TYPE "RoofType" AS ENUM ('THATCH', 'TIMBER', 'TILE', 'METAL', 'CONCRETE');

CREATE TYPE "AlertSource" AS ENUM ('NASA_FIRMS', 'SAWS', 'FPA', 'MANUAL');

CREATE TYPE "AlertStatus" AS ENUM ('NEW', 'PROCESSING', 'MATCHED', 'DISPATCHED', 'RESOLVED', 'FALSE_POSITIVE');

CREATE TYPE "MatchStatus" AS ENUM ('PENDING', 'DISPATCHED', 'PROTECTED', 'MISSED');

CREATE TYPE "DispatchStatus" AS ENUM ('PENDING', 'ACKNOWLEDGED', 'EN_ROUTE', 'ON_SCENE', 'COMPLETE', 'ABORTED');

CREATE TYPE "DroneStatus" AS ENUM ('IDLE', 'PRE_FLIGHT', 'IN_FLIGHT', 'RETURNING', 'CHARGING', 'MAINTENANCE', 'OFFLINE');

-- ── Clients ────────────────────────────────────────────────────────────────────

CREATE TABLE "clients" (
    "id"           TEXT NOT NULL,
    "name"         TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "active"       BOOLEAN NOT NULL DEFAULT true,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- ── Properties ─────────────────────────────────────────────────────────────────

CREATE TABLE "properties" (
    "id"           TEXT NOT NULL,
    "clientId"     TEXT NOT NULL,
    "address"      TEXT NOT NULL,
    "lat"          DOUBLE PRECISION NOT NULL,
    "lng"          DOUBLE PRECISION NOT NULL,
    "priorityTier" "PriorityTier" NOT NULL DEFAULT 'STANDARD',
    "roofType"     "RoofType" NOT NULL DEFAULT 'TILE',
    "areaM2"       DOUBLE PRECISION,
    "active"       BOOLEAN NOT NULL DEFAULT true,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- Spatial index on property coordinates for fast geofence queries
CREATE INDEX "properties_location_idx"
    ON "properties" USING GIST (ST_MakePoint("lng", "lat")::geography);

-- ── Fire Alerts ────────────────────────────────────────────────────────────────

CREATE TABLE "fire_alerts" (
    "id"                 TEXT NOT NULL,
    "source"             "AlertSource" NOT NULL,
    "externalId"         TEXT,
    "lat"                DOUBLE PRECISION NOT NULL,
    "lng"                DOUBLE PRECISION NOT NULL,
    "confidencePct"      INTEGER,
    "brightnessThermal"  DOUBLE PRECISION,
    "frp"                DOUBLE PRECISION,
    "acqDatetime"        TIMESTAMP(3) NOT NULL,
    "rawPayload"         JSONB NOT NULL,
    "processedAt"        TIMESTAMP(3),
    "status"             "AlertStatus" NOT NULL DEFAULT 'NEW',
    "createdAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"          TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fire_alerts_pkey" PRIMARY KEY ("id")
);

-- ── Property Alerts (matching join) ────────────────────────────────────────────

CREATE TABLE "property_alerts" (
    "id"            TEXT NOT NULL,
    "alertId"       TEXT NOT NULL,
    "propertyId"    TEXT NOT NULL,
    "distanceM"     DOUBLE PRECISION NOT NULL,
    "priorityScore" DOUBLE PRECISION NOT NULL,
    "status"        "MatchStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_alerts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "property_alerts_alertId_propertyId_key" UNIQUE ("alertId", "propertyId")
);

-- ── Dispatch Orders ────────────────────────────────────────────────────────────

CREATE TABLE "dispatch_orders" (
    "id"               TEXT NOT NULL,
    "propertyAlertId"  TEXT NOT NULL,
    "crewId"           TEXT NOT NULL,
    "droneId"          TEXT,
    "approachVector"   JSONB NOT NULL,
    "windData"         JSONB NOT NULL,
    "notificationSent" BOOLEAN NOT NULL DEFAULT false,
    "notificationAt"   TIMESTAMP(3),
    "status"           "DispatchStatus" NOT NULL DEFAULT 'PENDING',
    "completedAt"      TIMESTAMP(3),
    "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"        TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dispatch_orders_pkey" PRIMARY KEY ("id")
);

-- ── Crews ──────────────────────────────────────────────────────────────────────

CREATE TABLE "crews" (
    "id"        TEXT NOT NULL,
    "name"      TEXT NOT NULL,
    "phone"     TEXT NOT NULL,
    "fcmToken"  TEXT,
    "active"    BOOLEAN NOT NULL DEFAULT true,
    "homeLat"   DOUBLE PRECISION,
    "homeLng"   DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "crews_pkey" PRIMARY KEY ("id")
);

-- ── Drones ─────────────────────────────────────────────────────────────────────

CREATE TABLE "drones" (
    "id"           TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "model"        TEXT NOT NULL DEFAULT 'DJI Agras T50',
    "flightHubId"  TEXT,
    "active"       BOOLEAN NOT NULL DEFAULT true,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drones_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "drones_serialNumber_key" ON "drones"("serialNumber");

-- ── Drone Telemetry ────────────────────────────────────────────────────────────

CREATE TABLE "drone_telemetry" (
    "id"          TEXT NOT NULL,
    "droneId"     TEXT NOT NULL,
    "lat"         DOUBLE PRECISION NOT NULL,
    "lng"         DOUBLE PRECISION NOT NULL,
    "altitudeM"   DOUBLE PRECISION NOT NULL,
    "batteryPct"  INTEGER NOT NULL,
    "tankLevelL"  DOUBLE PRECISION NOT NULL,
    "status"      "DroneStatus" NOT NULL,
    "missionId"   TEXT,
    "recordedAt"  TIMESTAMP(3) NOT NULL,
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drone_telemetry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "drone_telemetry_droneId_recordedAt_idx" ON "drone_telemetry"("droneId", "recordedAt");

-- ── Foreign Keys ───────────────────────────────────────────────────────────────

ALTER TABLE "properties"
    ADD CONSTRAINT "properties_clientId_fkey"
    FOREIGN KEY ("clientId") REFERENCES "clients"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_alerts"
    ADD CONSTRAINT "property_alerts_alertId_fkey"
    FOREIGN KEY ("alertId") REFERENCES "fire_alerts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_alerts"
    ADD CONSTRAINT "property_alerts_propertyId_fkey"
    FOREIGN KEY ("propertyId") REFERENCES "properties"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "dispatch_orders"
    ADD CONSTRAINT "dispatch_orders_propertyAlertId_fkey"
    FOREIGN KEY ("propertyAlertId") REFERENCES "property_alerts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
