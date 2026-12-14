import { randomUUID } from 'node:crypto';
import { AuthRepository } from '../repositories/auth.repository.js';
import { SessionRepository } from "../repositories/session.repository.js";
import type { RegisterInput } from '../schemas/register.schema.js';
import type { LoginSchema } from '../schemas/login.schema.js';
import { AppError } from '../../../common/errors/app-error.js';
import { HTTP_STATUS } from '../../../common/constants/http-status.js';
import { ERROR_CODES, type ErrorCode } from '../../../common/constants/error-codes.js';
import { hashPassword } from '../../../common/helpers/password.helper.js';
import { comparePassword } from '../../../common/helpers/password.helper.js';
import type { AuthTokens, SessionMetadata } from '../types/auth.types.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, type RefreshTokenPayload } from '../../../common/helpers/jwt.helper.js';
import { EmailVerificationService } from './email-verification.service.js';
import { EmailVerificationRepository } from '../repositories/email-verification.repository.js';
import { env } from '../../../config/env.js';


const unauthorized = (code: ErrorCode, message: string) =>
  new AppError({
    statusCode: HTTP_STATUS.UNAUTHORIZED,
    code,
    message,
  });

export class AuthService {private readonly repository: AuthRepository;
  private readonly sessionRepository: SessionRepository;
  private readonly emailVerificationService: EmailVerificationService;

  constructor(
    repository = new AuthRepository(),
    sessionRepository = new SessionRepository(),
    emailVerificationService?: EmailVerificationService,
  ) {
    this.repository = repository;
    this.sessionRepository = sessionRepository;

    this.emailVerificationService =
      emailVerificationService ??
      new EmailVerificationService(
        new EmailVerificationRepository(),
        repository,
      );
  }



  async register(data: RegisterInput,requestMetadata: Partial<SessionMetadata> = {}) {
    const existingUser = await this.repository.findByEmail(data.email);

    if (existingUser) {
      throw new AppError({
        statusCode: HTTP_STATUS.CONFLICT,
        code: ERROR_CODES.EMAIL_ALREADY_EXISTS,
        message: 'This User already exists',
      });
    }

    const hashedPassword = await hashPassword(data.password);

    const user = await this.repository.create({
      name: data.name,
      email: data.email,
      password: hashedPassword,
    });

  // Send email verification code.
  let emailSent = true;

  try {
    await this.emailVerificationService.sendVerificationCode(user.id);
  } catch {
    emailSent = false;
  }

 return {
      user: { id: user.id, name: user.name, email: user.email },
     verificationRequired: true,
     emailSent,
    };
  }

  async login(data: LoginSchema, requestMetadata: Partial<SessionMetadata> = {}) {
    const user = await this.repository.findByEmail(data.email);

    if (!user|| !(await comparePassword(data.password, user.password))) {
        throw unauthorized(
        ERROR_CODES.INVALID_CREDENTIALS,
        'Invalid email or password.',
      );
      
    }
    if (!user.isEmailVerified) {
  throw new AppError({
    statusCode: HTTP_STATUS.FORBIDDEN,
    code: ERROR_CODES.EMAIL_NOT_VERIFIED,
    message: 'Please verify your email address before logging in.',
  });
}
        const tokens = await this.createSessionTokens(user.id, { ...requestMetadata, ...data.device });

 return {
      user: { id: user.id, name: user.name, email: user.email },
      ...tokens,
    };
  }

  async refresh(
    refreshToken: string,
  ):Promise<AuthTokens> {
        let payload: RefreshTokenPayload;

    try {
        payload = verifyRefreshToken(refreshToken);
    }catch {
       throw unauthorized(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        'Refresh token is invalid or expired.',
      );
    }
   
    const session = await this.sessionRepository.findById(payload.sessionId);
   
    if (!session|| session.userId !== payload.sub) {
      throw unauthorized(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        'Refresh token does not belong to an active session.',
      );
    }
        const currentRefreshTokenHash = session.refreshTokenHash;


    if ( session.revokedAt ||
      session.expiresAt.getTime() <= Date.now() ||
      !currentRefreshTokenHash) {
  throw unauthorized(
        ERROR_CODES.SESSION_EXPIRED,
        'Session is expired or revoked.',
      );
    }
     const isRefreshTokenValid = await comparePassword(
      refreshToken,
      currentRefreshTokenHash,
    );
  if (!isRefreshTokenValid) {
      // Reject stale/replayed tokens without revoking other devices.
      // A concurrent refresh may have already rotated this session's token.
      throw unauthorized(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        'Refresh token is no longer valid. Please retry authentication.',
      );
    }
     const newRefreshToken = generateRefreshToken({
      sub: payload.sub,
      sessionId: session.id,
    });
    const newRefreshTokenHash = await hashPassword(newRefreshToken);
    const now = new Date();

    const rotated = await this.sessionRepository.rotateRefreshToken(
      session.id,
      currentRefreshTokenHash,
      newRefreshTokenHash,
      now,
      new Date(now.getTime() + env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000),
    );
 if (!rotated) {
      // Another request may have rotated the token first. Do not revoke
      // the account's other sessions, or even this session, on this race.
      throw unauthorized(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        'Refresh token was already rotated. Retry with the latest cookie.',
      );
    }
       return {
      accessToken: generateAccessToken({
        sub: payload.sub,
        sessionId: session.id,
      }),
      refreshToken: newRefreshToken,
    };
  }





  async me(userId: string) {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.USER_NOT_FOUND,
        message: 'User not found.',
      });

    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
    }
  }


  private async createSessionTokens(
    userId: string ,
    metadata:SessionMetadata
  ): Promise<AuthTokens> {
    const sessionId = randomUUID();
    const expiresAt = new Date(
      Date.now() +
        env.JWT_REFRESH_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
    );
    const refreshToken = generateRefreshToken({
      sub: userId,
      sessionId,
    });
        const refreshTokenHash = await hashPassword(refreshToken);

    //
      await this.sessionRepository.create({
      id: sessionId,
      user: { connect: { id: userId } },
      deviceId: metadata.deviceId,
      deviceName: metadata.deviceName ?? null,
      deviceType: metadata.deviceType ?? null,
      platform: metadata.platform ?? null,
      osVersion: metadata.osVersion ?? null,
      appVersion: metadata.appVersion ?? null,
      ipAddress: metadata.ipAddress ?? null,
      userAgent: metadata.userAgent ?? null,
      expiresAt,
      lastUsedAt: new Date(),
      refreshTokenHash,
    });
     return {
      accessToken: generateAccessToken({
        sub: userId,
        sessionId,
      }),
      refreshToken,
    };

  }

   async logout(refreshToken: string): Promise<void> {
    let payload: RefreshTokenPayload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      // Logout is idempotent: an invalid/expired cookie should still be cleared.
      return;
    }

    const session = await this.sessionRepository.findById(payload.sessionId);
    if (!session || session.userId !== payload.sub || !session.refreshTokenHash) {
      return;
    }

    const isCurrentToken = await comparePassword(
      refreshToken,
      session.refreshTokenHash,
    );

    if (isCurrentToken) {
      await this.sessionRepository.revokeById(session.id, 'USER_LOGOUT');
    }
  }
}
