
import { Router } from 'express';

import {
  emailVerificationController,
} from '../controllers/email-verification.controller.js';

import {
  verifyEmailSchema,
  resendVerificationSchema,
} from '../schemas/email-verification.schema.js';

import { validate } from '../../../middlewares/validate.middleware.js';

const router = Router();

router.post(
  '/verify-email',
  validate({
    body: verifyEmailSchema,
  }),
  emailVerificationController.verifyEmail,
);

router.post(
  '/resend-verification',
  validate({
    body: resendVerificationSchema,
  }),
  emailVerificationController.resendVerification,
);

export default router;
