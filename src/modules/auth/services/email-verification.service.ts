import { env } from '../../../config/env.js';
import { AppError } from '../../../common/errors/app-error.js';
import { EmailVerificationRepository } from '../../auth/repositories/email-verification.repository.js';
import { AuthRepository } from '../../auth/repositories/auth.repository.js';
import { emailService } from '../../../infrastructure/email.service.js';
import {
  generateOtp,
  hashOtp,
  verifyOtpHash,
} from '../../../common/helpers/otp.helper.js';
import { HTTP_STATUS } from '../../../common/constants/http-status.js';
import { ERROR_CODES } from '../../../common/constants/error-codes.js';

export class EmailVerificationService {
  constructor(
    private readonly emailVerificationRepository: EmailVerificationRepository,
    private readonly authRepository: AuthRepository,
  ) {}

  async sendVerificationCode(userId: string): Promise<void> {
    const user = await this.authRepository.findById(userId);

    if (!user) {
      throw new AppError({
        code: ERROR_CODES.USER_NOT_FOUND,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: 'User not found',
        isOperational: true,
      });
    }

    if (user.isEmailVerified) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Email is already verified',
        isOperational: true,
      });
    }

    const currentVerification =
      await this.emailVerificationRepository.findByUserId(userId);

    if (currentVerification) {
      const elapsedSeconds =
        (Date.now() - currentVerification.lastSentAt.getTime()) / 1000;

      if (elapsedSeconds < env.OTP_RESEND_COOLDOWN_SECONDS) {
        const remainingSeconds = Math.ceil(
          env.OTP_RESEND_COOLDOWN_SECONDS - elapsedSeconds,
        );

        throw new AppError({
          code: ERROR_CODES.VALIDATION_ERROR,
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: `Please wait ${remainingSeconds} seconds before requesting a new code.`,
          isOperational: true,
        });
      }
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const sentAt = new Date();
    const expiresAt = new Date(
      sentAt.getTime() + env.OTP_EXPIRES_IN_MINUTES * 60 * 1000,
    );

    await this.emailVerificationRepository.createOrUpdate({
      userId,
      otpHash,
      expiresAt,
      lastSentAt: sentAt,
    });

    try {
      await emailService.sendVerificationCode(user.email, otp);
    } catch (error) {
      // Allow the user to request a new code immediately if email delivery fails.
      await this.emailVerificationRepository.resetLastSentAt(userId);

      throw new AppError({
        statusCode: HTTP_STATUS.BAD_REQUEST,
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Unable to send verification email. Please try again.',
        isOperational: true,
        details: error,
      });
    }
  }

  async verifyEmail(
    email: string,
    otp: string,
  ): Promise<{ verified: boolean }> {
    const user = await this.authRepository.findByEmail(email);

    if (!user) {
      throw new AppError({
        code: ERROR_CODES.USER_NOT_FOUND,
        statusCode: HTTP_STATUS.NOT_FOUND,
        message: 'User not found',
        isOperational: true,
      });
    }

    if (user.isEmailVerified) {
      return { verified: true };
    }

    const verification =
      await this.emailVerificationRepository.findByUserId(user.id);

    if (!verification) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'No verification code found. Please request a new code.',
        isOperational: true,
      });
    }

    if (verification.expiresAt.getTime() <= Date.now()) {
      await this.emailVerificationRepository.deleteByUserId(user.id);

      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Verification code has expired. Please request a new code.',
        isOperational: true,
      });
    }

    if (verification.attempts >= env.OTP_MAX_ATTEMPTS) {
      await this.emailVerificationRepository.deleteByUserId(user.id);

      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message:
          'Maximum verification attempts exceeded. Please request a new code.',
        isOperational: true,
      });
    }

    const isValid = verifyOtpHash(otp, verification.otpHash);

    if (!isValid) {
      await this.emailVerificationRepository.incrementAttempts(user.id);

      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Invalid verification code',
        isOperational: true,
      });
    }

    const completed =
      await this.emailVerificationRepository.completeVerification(
        user.id,
        verification.otpHash,
      );

    if (!completed) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: HTTP_STATUS.BAD_REQUEST,
        message: 'Verification failed. Please request a new code.',
        isOperational: true,
      });
    }

    return { verified: true };
  }

  async resendVerificationCode(email: string): Promise<void> {
    const user = await this.authRepository.findByEmail(email);

    // Keep the response generic to avoid exposing whether an email exists.
    if (!user || user.isEmailVerified) {
      return;
    }

    await this.sendVerificationCode(user.id);
  }
}