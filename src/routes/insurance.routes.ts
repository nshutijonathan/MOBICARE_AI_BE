import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { insuranceService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

const saveUserInsuranceSchema = z.object({
  insuranceProviderId: z.string().min(1),
  schemeName: z.string().min(1).max(120),
  memberReference: z.string().max(80).optional(),
  isPrimary: z.boolean().optional(),
});

const matchQuerySchema = z.object({
  insuranceProviderId: z.string().optional(),
  insuranceName: z.string().optional(),
  schemeName: z.string().optional(),
  service: z.string().optional(),
  city: z.string().optional(),
});

// Public: list insurance providers & run insurance matching
router.get(
  '/providers',
  asyncHandler(async (_req, res) => {
    const result = await insuranceService.listProviders();
    sendSuccess(res, result);
  })
);

router.get(
  '/match',
  validate({ query: matchQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const result = await insuranceService.matchFacilitiesByInsurance({
      insuranceProviderId: q.insuranceProviderId,
      insuranceName: q.insuranceName,
      schemeName: q.schemeName,
      serviceQuery: q.service,
      city: q.city,
    });
    sendSuccess(res, result);
  })
);

// Authenticated: user saved insurance profile
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const insurances = await insuranceService.getUserInsurances(req.user!.userId);
    sendSuccess(res, { insurances });
  })
);

router.post(
  '/me',
  requireAuth,
  validate({ body: saveUserInsuranceSchema }),
  asyncHandler(async (req, res) => {
    const insurance = await insuranceService.saveUserInsurance(
      req.user!.userId,
      req.body
    );
    sendSuccess(res, { insurance }, 201);
  })
);

router.delete(
  '/me/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const result = await insuranceService.deleteUserInsurance(
      req.user!.userId,
      req.params.id
    );
    sendSuccess(res, result);
  })
);

export const insuranceRoutes = router;
