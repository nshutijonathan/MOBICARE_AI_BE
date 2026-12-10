import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { userService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

router.use(requireAuth);

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().min(7).max(30).optional(),
  preferredLanguage: z.enum(['en', 'rw', 'fr']).optional(),
  location: z
    .object({
      city: z.string().max(80).optional(),
      district: z.string().max(80).optional(),
      address: z.string().max(200).optional(),
      coordinates: z
        .object({
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
        })
        .optional(),
    })
    .optional(),
  privacyConsent: z
    .object({
      medicalReportProcessing: z.boolean().optional(),
      saveVoiceTranscripts: z.boolean().optional(),
    })
    .optional(),
});

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const profile = await userService.getProfile(req.user!.userId);
    sendSuccess(res, profile);
  })
);

router.get(
  '/me/dashboard',
  asyncHandler(async (req, res) => {
    const dashboard = await userService.getDashboardSummary(req.user!.userId);
    sendSuccess(res, dashboard);
  })
);

router.patch(
  '/me',
  validate({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const updated = await userService.updateProfile(req.user!.userId, req.body);
    sendSuccess(res, { user: updated });
  })
);

router.post(
  '/me/saved-facilities/:facilityId',
  asyncHandler(async (req, res) => {
    const result = await userService.toggleSavedFacility(
      req.user!.userId,
      req.params.facilityId
    );
    sendSuccess(res, result);
  })
);

router.delete(
  '/me',
  asyncHandler(async (req, res) => {
    const result = await userService.deleteAccount(req.user!.userId);
    sendSuccess(res, result);
  })
);

export const userRoutes = router;
