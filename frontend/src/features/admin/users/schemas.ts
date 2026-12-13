import { z } from 'zod';

const base = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().min(1, 'Email is required').email('Invalid email'),
  role: z.enum(['admin', 'driver', 'co-driver']),
  phone: z.string().min(5, 'Phone is required'),
  isActive: z.boolean().default(true),
});

export const userCreateSchema = base.extend({
  password: z.string().min(8, 'Min 8 characters'),
});

export const userUpdateSchema = base.extend({
  password: z.string().min(8, 'Min 8 characters').or(z.literal('')).optional(),
});

export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;