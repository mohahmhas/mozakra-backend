import { z } from 'zod';
import { deviceMetadataSchema } from './device-metadata.schema.js';

export const registerSchema = z.object({
  name: z.string().trim().min(3, 'Name must be at least 3 characters.').max(100),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
  device: deviceMetadataSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
