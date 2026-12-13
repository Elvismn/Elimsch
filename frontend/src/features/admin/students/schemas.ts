import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Required');

export const studentSchema = z
  .object({
    firstName: z.string().min(1, 'First name required'),
    lastName: z.string().min(1, 'Last name required'),
    parentId: objectId,
    gradeOrClass: z.string().optional(),
    amRouteId: z.string().optional(),
    amStopId: z.string().optional(),
    pmRouteId: z.string().optional(),
    pmStopId: z.string().optional(),
  })
  .refine(
    (d) => (Boolean(d.amRouteId) && Boolean(d.amStopId)) || (Boolean(d.pmRouteId) && Boolean(d.pmStopId)),
    { message: 'At least one of AM or PM assignment must be complete', path: ['amRouteId'] },
  )
  .refine(
    (d) => !d.amRouteId || Boolean(d.amStopId),
    { message: 'Select an AM stop', path: ['amStopId'] },
  )
  .refine(
    (d) => !d.pmRouteId || Boolean(d.pmStopId),
    { message: 'Select a PM stop', path: ['pmStopId'] },
  );

export type StudentInput = z.infer<typeof studentSchema>;