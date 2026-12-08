import { prisma } from '../../../config/prisma.js';
import type { Prisma, Session } from '../../../generated/prisma/client.js';

export class SessionRepository {
  async create(data: Prisma.SessionCreateInput): Promise<Session> {
    return prisma.session.create({ data });
  }

  async findById(id: string): Promise<Session | null> {
    return prisma.session.findUnique({ where: { id } });
  }

  async findActiveById(id: string) {
    return prisma.session.findFirst({
      where: {
        id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { id: true, userId: true },
    });
  }

  async rotateRefreshToken(  
    sessionId: string,
    currentRefreshTokenHash: string,
    newRefreshTokenHash: string,
    lastUsedAt: Date,
    expiresAt: Date,
  ): Promise<boolean> {
    const result = await prisma.session.updateMany({
      where: {
        id: sessionId,
        refreshTokenHash: currentRefreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: lastUsedAt },
      },
      data: {
        refreshTokenHash: newRefreshTokenHash,
        lastUsedAt,
        expiresAt,
      },
    });

    return result.count === 1;
  }

  async revokeById(
    sessionId: string,
    reason: string,
  ): Promise<void> {
    await prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
        refreshTokenHash: null,
      },
    });
  }

  async revokeAllByUserId(
    userId: string,
    reason: string,
  ): Promise<void> {
    await prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokedReason: reason,
        refreshTokenHash: null,
      },
    });
  }

  async findByUserIdForManagement(userId: string) {
    return prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        deviceId: true,
        deviceName: true,
        deviceType: true,
        platform: true,
        osVersion: true,
        appVersion: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
        lastUsedAt: true,
        ipAddress: true,
        userAgent: true,
      },
      orderBy: { lastUsedAt: 'desc' },
    });
  }
}