import { z } from 'zod';

export const AlertSourceSchema = z.enum(['NASA_FIRMS', 'SAWS', 'FPA', 'MANUAL']);
export type AlertSource = z.infer<typeof AlertSourceSchema>;

export const FireAlertSchema = z.object({
  id: z.string().uuid(),
  source: AlertSourceSchema,
  externalId: z.string().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  confidencePct: z.number().int().min(0).max(100).optional(),
  brightnessThermal: z.number().optional(),
  frp: z.number().optional(),
  acqDatetime: z.string().datetime(),
  rawPayload: z.record(z.unknown()),
});

export type FireAlert = z.infer<typeof FireAlertSchema>;

// Published to RabbitMQ exchange: fire.alerts
export const FireAlertEventSchema = FireAlertSchema.extend({
  publishedAt: z.string().datetime(),
});
export type FireAlertEvent = z.infer<typeof FireAlertEventSchema>;
