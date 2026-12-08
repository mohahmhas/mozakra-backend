  import jwt,{ type JwtPayload } from "jsonwebtoken";
  import { randomUUID } from 'node:crypto';
  import { env } from '../../config/env.js';

  // export interface JwtPayload {
  //   userId: string;
  // }
  export interface AccessTokenPayload {
  sub: string;
  sessionId: string;
  jti: string;
  }

  // export interface RefreshTokenPayload {
  //   userId: string;
  //   sessionId: string;
  // }

 export interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
  jti: string;
}

export const generateAccessToken = (
  payload: Omit<AccessTokenPayload, 'jti'>,
): string => {
  return jwt.sign(
    { ...payload, jti: randomUUID() },
    env.JWT_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN },
  );
};


 export const generateRefreshToken = (
  payload: Omit<RefreshTokenPayload, 'jti'>,
): string => {
  return jwt.sign(
    { ...payload, jti: randomUUID() },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN },
  );
};

const isTokenObject = (payload: string | JwtPayload): payload is JwtPayload =>
  typeof payload !== 'string';

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const payload = jwt.verify(token, env.JWT_SECRET);

  if (
    !isTokenObject(payload) ||
    typeof payload.sub !== 'string' ||
    typeof payload.sessionId !== 'string' ||
    typeof payload.jti !== 'string'
  ) {
    throw new Error('Invalid access token payload.');
  }

  return {
    sub: payload.sub,
    sessionId: payload.sessionId,
    jti: payload.jti,
  };
};

 export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const payload = jwt.verify(token, env.JWT_REFRESH_SECRET);

  if (
    !isTokenObject(payload) ||
    typeof payload.sub !== 'string' ||
    typeof payload.sessionId !== 'string' ||
    typeof payload.jti !== 'string'
  ) {
    throw new Error('Invalid refresh token payload.');
  }

  return {
    sub: payload.sub,
    sessionId: payload.sessionId,
    jti: payload.jti,
  };
};