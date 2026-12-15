import type { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';

import { AppError } from '../../../common/errors/app-error.js';
import { HTTP_STATUS } from '../../../common/constants/http-status.js';
import { ERROR_CODES } from '../../../common/constants/error-codes.js';
import type { AuthTokens, SessionMetadata } from '../types/auth.types.js';
import { env } from '../../../config/env.js';
import type { verifyAccessToken } from '../../../common/helpers/jwt.helper.js';


const refreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
};

const clearRefreshCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

export class AuthController {
  constructor(private readonly service = new AuthService()) {}

  logout = async (req: Request, res: Response): Promise<void> => {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      await this.service.logout(refreshToken);
    }

    res.clearCookie('refreshToken', clearRefreshCookieOptions);
    res.status(200).json({
      success: true,
      message: 'Logout successful.',
    });
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Refresh token is missing.',
      });
    }

    let result: AuthTokens;
    try {
      result = await this.service.refresh(refreshToken);
    } catch (error) {
      res.clearCookie('refreshToken', clearRefreshCookieOptions);
      throw error;
    }

    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.status(200).json({
      success: true,
      message: 'Token refreshed.',
      data: { accessToken: result.accessToken },
    });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.me(req.user!.id);
    res.status(200).json({
      success: true,
      message: 'User data retrieved successfully.',
      data: user,
    });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const metadata: Partial<SessionMetadata> = {};
    if (req.ip) metadata.ipAddress = req.ip;

    const userAgent = req.get('user-agent');
    if (userAgent) metadata.userAgent = userAgent;

    const result = await this.service.login(req.body, metadata);

    res.cookie('refreshToken', result.refreshToken, refreshCookieOptions);
    res.status(200).json({
      success: true,
      message: 'User logged in successfully.',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  };

  register = async (req: Request, res: Response): Promise<void> => {
  const metadata: Partial<SessionMetadata> = {};

  if (req.ip) {
    metadata.ipAddress = req.ip;
  }

  const userAgent = req.get('user-agent');

  if (userAgent) {
    metadata.userAgent = userAgent;
  }

  const result = await this.service.register(req.body, metadata);

  res.status(201).json({
    success: true,
    message: result.emailSent
      ? 'Registration successful. Please verify your email.'
      : 'Registration successful, but verification email could not be sent. Please request a new code.',
    data: {
      user: result.user,
      verificationRequired: result.verificationRequired,
      emailSent: result.emailSent,
    },
  });
};
}