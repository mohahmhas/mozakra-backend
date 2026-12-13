
import { prisma } from '../../../config/prisma.js';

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
    return prisma.emailVerification.update({
      where: { userId },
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
}
