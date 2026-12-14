import type { User } from '../../../generated/prisma/client.js';


export interface SessionMetadata {
  deviceId: string;

  deviceName?: string | undefined;
  deviceType?: string | undefined;
  platform?: string | undefined;
  osVersion?: string | undefined;
  appVersion?: string | undefined;

  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}


export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type AuthUser = Omit<User, 'password'>;
export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  
}
export interface RegisterResponse {
  user: Pick<User, 'id' | 'name' | 'email'>;
  verificationRequired: true;
  emailSent: boolean;
}

export interface VerifyEmailResponse {
  verified: boolean;
}

export interface ResendVerificationResponse {
  message: string;
}