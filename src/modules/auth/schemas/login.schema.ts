import { z, email } from 'zod';
import { deviceMetadataSchema } from './device-metadata.schema.js';

export const loginSchema = z.object({
  email: email().trim().toLowerCase(),
  password: z.string().min(8).max(100),
  device: deviceMetadataSchema,
});

export type LoginSchema = z.infer<typeof loginSchema>;
