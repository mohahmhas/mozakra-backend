import { z } from 'zod';

export const deviceMetadataSchema = z.object({
  deviceId: z.string().uuid('deviceId must be a valid UUID'),
  deviceName: z.string().trim().min(1).max(100).optional(),
  deviceType: z.string().trim().min(1).max(30).optional(),
  platform: z.string().trim().min(1).max(30).optional(),
  osVersion: z.string().trim().min(1).max(50).optional(),
  appVersion: z.string().trim().min(1).max(30).optional(),
});
