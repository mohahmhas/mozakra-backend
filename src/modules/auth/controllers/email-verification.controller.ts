import type {
  Request,
  Response,
  NextFunction,
} from 'express';

import { EmailVerificationService } from '../../email-verification/service/email-verification.service.js';

import { EmailVerificationRepository } from '../repositories/email-verification.repository.js';

import { AuthRepository } from '../repositories/auth.repository.js';

const emailVerificationService = new EmailVerificationService(
  new EmailVerificationRepository(),
  new AuthRepository(),
);

export class EmailVerificationController {
  async verifyEmail(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { email, code } = req.body as {
        email: string;
        code: string;
      };

      const result =
        await emailVerificationService.verifyEmail(email, code);

      res.status(200).json({
        success: true,
        message: 'Email verified successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async resendVerification(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { email } = req.body as {
        email: string;
      };

      await emailVerificationService.resendVerificationCode(email);

      res.status(200).json({
        success: true,
        message:
          'If the account requires verification, a code will be sent to the email address.',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const emailVerificationController =
  new EmailVerificationController();