
import {
  createHmac,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';

import { env } from '../../config/env.js';

export function generateOtp(): string {
  return randomInt(100000, 1000000).toString();
}

export function hashOtp(otp: string): string {
  return createHmac('sha256', env.OTP_HASH_SECRET)
    .update(otp)
    .digest('hex');
}

export function verifyOtpHash(
  otp: string,
  storedHash: string,
): boolean {
  const incomingHash = Buffer.from(hashOtp(otp), 'hex');
  const savedHash = Buffer.from(storedHash, 'hex');

  if (incomingHash.length !== savedHash.length) {
    return false;
  }

  return timingSafeEqual(incomingHash, savedHash);
}
