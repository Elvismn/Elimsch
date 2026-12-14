import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Required');

export const createTripSchema = z.object({
  routeId: objectId,
  vehicleId: objectId,
  driverId: objectId,
  coDriverId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid co-driver').or(z.literal('')).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
});

export type CreateTripInput = z.infer<typeof createTripSchema>;