import { SessionRepository } from '../repositories/session.repository.js';

import { AppError } from '../../../common/errors/app-error.js';

import { HTTP_STATUS } from '../../../common/constants/http-status.js';
import { ERROR_CODES } from '../../../common/constants/error-codes.js';




export class SessionService {
  constructor(
    private readonly sessionRepository = new SessionRepository(),
  ) {}


  async getUserSessions(userId: string, currentSessionId: string) {
    const sessions = await this.sessionRepository.findByUserIdForManagement(userId);
    return sessions.map((session) => ({
      ...session,
      isCurrent: session.id === currentSessionId,
    }));
  }

   async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.sessionRepository.findById(sessionId);

    if (!session || session.userId !== userId) {
      throw new AppError({
        statusCode: HTTP_STATUS.NOT_FOUND,
        code: ERROR_CODES.SESSION_NOT_FOUND,
        message: 'Session not found.',
      });
    }

    await this.sessionRepository.revokeById(sessionId, 'USER_REVOKED');
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await this.sessionRepository.revokeAllByUserId(userId, 'USER_REVOKED_ALL');
  }
}