import { z } from 'zod';
import { FireAlertSchema } from './fire-alert.schema';

export const PriorityTierSchema = z.enum(['CRITICAL', 'HIGH', 'STANDARD', 'LOW']);
export type PriorityTier = z.infer<typeof PriorityTierSchema>;

export const RoofTypeSchema = z.enum(['THATCH', 'TIMBER', 'TILE', 'METAL', 'CONCRETE']);
export type RoofType = z.infer<typeof RoofTypeSchema>;

export const MatchedPropertySchema = z.object({
  propertyId: z.string().uuid(),
  clientId: z.string().uuid(),
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  priorityTier: PriorityTierSchema,
  roofType: RoofTypeSchema,
  distanceM: z.number(),
  priorityScore: z.number(),
});
export type MatchedProperty = z.infer<typeof MatchedPropertySchema>;

// Published to RabbitMQ queue: dispatch.queue
export const MatchedPropertyAlertEventSchema = z.object({
  propertyAlertId: z.string().uuid(),
  alert: FireAlertSchema,
  matchedProperties: z.array(MatchedPropertySchema),
  windData: z.object({
    directionDeg: z.number(),
    speedKmh: z.number(),
    gustKmh: z.number().optional(),
    source: z.string(),
    recordedAt: z.string().datetime(),
  }),
  publishedAt: z.string().datetime(),
});
export type MatchedPropertyAlertEvent = z.infer<typeof MatchedPropertyAlertEventSchema>;
