
import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

import { AppError } from '../common/errors/app-error.js';
import { ERROR_CODES } from '../common/constants/error-codes.js';
import { HTTP_STATUS } from '../common/constants/http-status.js';

interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
  headers?: ZodType;
}

export const validate =
  (schemas: ValidationSchemas): RequestHandler =>
  async (req, _res, next) => {
    try {
      const locations = [
        ['body', req.body],
        ['query', req.query],
        ['params', req.params],
        ['headers', req.headers],
      ] as const;

      for (const [key, value] of locations) {
        const schema = schemas[key];

        if (!schema) {
          continue;
        }

        const result = await schema.safeParseAsync(value);

        if (!result.success) {
          return next(
            new AppError({
              statusCode: HTTP_STATUS.BAD_REQUEST,
              code: ERROR_CODES.VALIDATION_ERROR,
              message: 'Validation failed',
              details: result.error.flatten(),
            }),
          );
        }

        switch (key) {
          case 'body':
            req.body = result.data;
            break;

          case 'query':
            Object.assign(req.query, result.data);
            break;

          case 'params':
            Object.assign(req.params, result.data);
            break;

          case 'headers':
            Object.assign(req.headers, result.data);
            break;
        }
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
