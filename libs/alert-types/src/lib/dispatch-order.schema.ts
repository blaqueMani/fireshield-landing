import { z } from 'zod';

export const ApproachVectorSchema = z.object({
  bearing: z.number().min(0).max(360),
  altitudeM: z.number().min(0).max(120),
  entryPoint: z.object({ lat: z.number(), lng: z.number() }),
  distanceM: z.number(),
  estimatedFlightSec: z.number().int(),
});
export type ApproachVector = z.infer<typeof ApproachVectorSchema>;

export const DispatchOrderSchema = z.object({
  id: z.string().uuid(),
  propertyAlertId: z.string().uuid(),
  crewId: z.string().uuid(),
  droneId: z.string().uuid().optional(),
  approachVector: ApproachVectorSchema,
  windData: z.object({
    directionDeg: z.number(),
    speedKmh: z.number(),
    gustKmh: z.number().optional(),
  }),
  targetProperty: z.object({
    address: z.string(),
    lat: z.number(),
    lng: z.number(),
    priorityTier: z.string(),
    roofType: z.string(),
  }),
  fireLocation: z.object({ lat: z.number(), lng: z.number() }),
  createdAt: z.string().datetime(),
});
export type DispatchOrder = z.infer<typeof DispatchOrderSchema>;
