import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { authService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().min(7).max(30).optional(),
  preferredLanguage: z.enum(['en', 'rw', 'fr']).optional(),
  location: z
    .object({
      city: z.string().max(80).optional(),
      district: z.string().max(80).optional(),
      address: z.string().max(200).optional(),
    })
    .optional(),
  privacyConsent: z
    .object({
      medicalReportProcessing: z.boolean().optional(),
      saveVoiceTranscripts: z.boolean().optional(),
    })
    .optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  '/register',
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    sendSuccess(res, result, 201);
  })
);

router.post(
  '/login',
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    sendSuccess(res, result);
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await authService.getMe(req.user!.userId);
    sendSuccess(res, { user });
  })
);

export const authRoutes = router;
