import type { RequestHandler } from 'express';
import { verifyAccessToken } from '../common/helpers/jwt.helper.js';
import { AppError } from '../common/errors/app-error.js';
import { HTTP_STATUS } from '../common/constants/http-status.js';
import { ERROR_CODES } from '../common/constants/error-codes.js';
import { SessionRepository } from '../modules/auth/repositories/session.repository.js';

const sessionRepository = new SessionRepository();

export const authMiddleware: RequestHandler = async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(new AppError({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Unauthorized access.',
    }));
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || !parts[1]) {
    return next(new AppError({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Invalid authorization header.',
    }));
  }

  let payload;
  try {
    payload = verifyAccessToken(parts[1]);
  } catch {
    return next(new AppError({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.UNAUTHORIZED,
      message: 'Access token is invalid or expired.',
    }));
  }

  try {
    const session = await sessionRepository.findActiveById(payload.sessionId);

    if (!session || session.userId !== payload.sub) {
      return next(new AppError({
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Session is no longer active.',
      }));
    }

    req.user = {
      id: payload.sub,
      sessionId: payload.sessionId,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};
