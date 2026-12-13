import { z } from 'zod';

export const vehicleSchema = z.object({
  plateNumber: z.string().min(2, 'Plate required'),
  makeModel: z.string().min(2, 'Make/model required'),
  capacity: z.coerce.number({ invalid_type_error: 'Required' }).int('Must be integer').positive('Must be > 0'),
  fuelTankCapacity: z.coerce.number({ invalid_type_error: 'Required' }).min(0, 'Must be ≥ 0'),
  currentOdometer: z.coerce.number({ invalid_type_error: 'Required' }).min(0, 'Must be ≥ 0'),
  status: z.enum(['active', 'maintenance', 'out-of-service']).default('active'),
});

export type VehicleInput = z.infer<typeof vehicleSchema>;