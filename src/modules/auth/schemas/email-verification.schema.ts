
import { z } from 'zod';

export const verifyEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),

  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Verification code must be exactly 6 digits'),
}).strict();

export const resendVerificationSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
}).strict();

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export type ResendVerificationInput = z.infer<
  typeof resendVerificationSchema
>;
