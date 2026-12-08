import { z } from 'zod';

export const updateUserSchema = z.object({
  name: z.string().trim().min(3).max(100).optional(),
  email: z.email().trim().toLowerCase().optional(),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Phone must use E.164 format').nullable().optional(),
  avatarUrl: z.url().nullable().optional(),
  birthDate: z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`)).nullable().optional(),
  gender: z.string().trim().max(30).nullable().optional(),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
