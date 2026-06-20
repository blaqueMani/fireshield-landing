export type DroneStatus = 'IDLE' | 'IN_FLIGHT' | 'RETURNING' | 'CHARGING' | 'OFFLINE';

export interface DroneState {
  droneId: string;
  serialNumber: string;
  lat: number;
  lng: number;
  altitudeM: number;
  batteryPct: number;
  tankLevelL: number;
  status: DroneStatus;
  recordedAt: string;
}

export type AlertStatus =
  | 'NEW'
  | 'PROCESSING'
  | 'MATCHED'
  | 'DISPATCHED'
  | 'RESOLVED'
  | 'FALSE_POSITIVE';

export type AlertSource = 'NASA_FIRMS' | 'SAWS' | 'FPA' | 'MANUAL';

export interface FireAlert {
  id: string;
  source: AlertSource;
  lat: number;
  lng: number;
  confidencePct?: number;
  frp?: number;
  acqDatetime: string;
  status: AlertStatus;
  createdAt: string;
}

export type PriorityTier = 'CRITICAL' | 'HIGH' | 'STANDARD' | 'LOW';

export interface Property {
  id: string;
  address: string;
  lat: number;
  lng: number;
  priorityTier: PriorityTier;
  roofType: string;
  client?: { name: string };
}

export type DispatchStatus =
  | 'PENDING'
  | 'ACKNOWLEDGED'
  | 'EN_ROUTE'
  | 'ON_SCENE'
  | 'COMPLETE'
  | 'ABORTED';

export interface DispatchOrder {
  id: string;
  status: DispatchStatus;
  crewId?: string;
  createdAt: string;
  propertyAlert?: {
    property: {
      address: string;
      lat: number;
      lng: number;
      priorityTier: PriorityTier;
    };
    alert: {
      lat: number;
      lng: number;
      source: AlertSource;
      confidencePct?: number;
    };
  };
}
