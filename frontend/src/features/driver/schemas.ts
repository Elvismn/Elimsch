import { z } from 'zod';

// Coerce HTML input strings → numbers. Empty string becomes "Required".
const positiveNumber = (msg: string) =>
  z.preprocess(
    (val) => (val === '' || val == null ? undefined : Number(val)),
    z.number({ invalid_type_error: 'Required' }).positive(msg),
  );

const nonNegativeNumber = (msg: string) =>
  z.preprocess(
    (val) => (val === '' || val == null ? undefined : Number(val)),
    z.number({ invalid_type_error: 'Required' }).nonnegative(msg),
  );

export const fuelLogSchema = z.object({
  vehicleId: z.string().regex(/^[a-f\d]{24}$/i, 'Select a vehicle'),
  tripId: z.string().nullable().optional(),
  litersAdded: positiveNumber('Must be greater than zero'),
  totalCost: nonNegativeNumber('Must be zero or more'),
  odometerReading: nonNegativeNumber('Must be zero or more'),
});

export type FuelLogInput = z.infer<typeof fuelLogSchema>;