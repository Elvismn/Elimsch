import { z } from 'zod';

export const stopSchema = z.object({
  // Preserved on edit so students pointing at this stop don't get orphaned
  _id: z.string().optional(),
  stopName: z.string().min(1, 'Stop name required'),
  longitude: z.coerce.number({ invalid_type_error: 'Required' }).min(-180, 'Min −180').max(180, 'Max 180'),
  latitude: z.coerce.number({ invalid_type_error: 'Required' }).min(-90, 'Min −90').max(90, 'Max 90'),
  geofenceRadiusMeters: z.coerce.number({ invalid_type_error: 'Required' }).min(0, 'Must be ≥ 0'),
});

export const routeSchema = z.object({
  name: z.string().min(1, 'Route name required'),
  shiftType: z.enum(['am', 'pm']),
  stops: z.array(stopSchema).min(1, 'At least one stop required'),
  isActive: z.boolean().default(true),
});

export type RouteInput = z.infer<typeof routeSchema>;
export type StopInput = z.infer<typeof stopSchema>;