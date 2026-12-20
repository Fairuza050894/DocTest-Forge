import { z } from 'zod';

export const HealthResponseSchema = z.strictObject({
  status: z.enum(['ok', 'degraded', 'unavailable']),
  checkedAt: z.iso.datetime(),
  dependencies: z.record(z.string(), z.enum(['ok', 'degraded', 'unavailable'])).optional(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadyResponseSchema = HealthResponseSchema;
export type ReadyResponse = z.infer<typeof ReadyResponseSchema>;
