
import { prisma } from '../../../config/prisma.js';
import { env } from '../../../config/env.js';

export class EmailVerificationRepository {
  async findByUserId(userId: string) {
    return prisma.emailVerification.findUnique({
      where: { userId },
    });
  }

  async createOrUpdate(data: {
    userId: string;
    otpHash: string;
    expiresAt: Date;
    lastSentAt: Date;
  }) {
    const { userId, ...verificationData } = data;

    return prisma.emailVerification.upsert({
      where: { userId },

      create: {
        userId,
        ...verificationData,
      },

      update: {
        ...verificationData,
        attempts: 0,
        verifiedAt: null,
      },
    });
  }

  async incrementAttempts(userId: string) {
    return prisma.emailVerification.updateMany({
      where: {
        userId,
        attempts: {
          lt: env.OTP_MAX_ATTEMPTS,
        },
      },

      data: {
        attempts: {
          increment: 1,
        },
      },
    });
  }

  async deleteByUserId(userId: string) {
    return prisma.emailVerification.deleteMany({
      where: { userId },
    });
  }

  async resetLastSentAt(userId: string) {
    return prisma.emailVerification.updateMany({
      where: { userId },

      data: {
        lastSentAt: new Date(0),
      },
    });
  }

  async completeVerification(
    userId: string,
    otpHash: string,
  ): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      const result = await tx.emailVerification.updateMany({
        where: {
          userId,
          otpHash,
          expiresAt: {
            gt: new Date(),
          },
          attempts: {
            lt: 5,
          },
          verifiedAt: null,
        },

        data: {
          verifiedAt: new Date(),
        },
      });

      if (result.count === 0) {
        return false;
      }

      await tx.user.update({
        where: { id: userId },

        data: {
          isEmailVerified: true,
        },
      });

      await tx.emailVerification.deleteMany({
        where: { userId },
      });

      return true;
    });
  }
}