import { z } from 'zod';

export const parentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(5, 'Phone is required'),
  email: z.string().email('Invalid email').or(z.literal('')).optional(),
  address: z.string().optional(),
  relationship: z.enum(['mother', 'father', 'guardian', 'other']).default('guardian'),
  isActive: z.boolean().default(true),
});

export type ParentInput = z.infer<typeof parentSchema>;