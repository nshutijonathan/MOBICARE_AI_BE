import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRoles } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { adminService, auditService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

router.use(requireAuth, requireRoles('admin'));

const updateVerificationSchema = z.object({
  verificationStatus: z.enum(['verified', 'pending', 'unverified', 'demo']),
});

const createInsuranceProviderSchema = z.object({
  providerName: z.string().min(2).max(140),
  shortCode: z.string().min(2).max(20),
  description: z.string().max(1000).optional(),
  schemes: z.array(z.string()).optional(),
  contactInformation: z
    .object({
      phone: z.string().optional(),
      email: z.string().email().optional(),
      website: z.string().url().optional(),
    })
    .optional(),
  verificationStatus: z.enum(['verified', 'pending', 'unverified', 'demo']).optional(),
  isDemo: z.boolean().optional(),
});

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const overview = await adminService.getOverview();
    sendSuccess(res, overview);
  })
);

router.get(
  '/verification-queue',
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const queue = await adminService.getVerificationQueue(page, limit);
    sendSuccess(res, queue);
  })
);

router.patch(
  '/facilities/:id/verification',
  validate({ body: updateVerificationSchema }),
  asyncHandler(async (req, res) => {
    const updated = await adminService.updateFacilityVerification(
      req.params.id,
      req.body.verificationStatus,
      req.user!
    );
    sendSuccess(res, { facility: updated });
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const users = await adminService.listUsers(page, limit, role);
    sendSuccess(res, users);
  })
);

router.post(
  '/insurance-providers',
  validate({ body: createInsuranceProviderSchema }),
  asyncHandler(async (req, res) => {
    const provider = await adminService.createInsuranceProvider(req.body, req.user!);
    sendSuccess(res, { provider }, 201);
  })
);

router.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 50;
    const resourceType =
      typeof req.query.resourceType === 'string' ? req.query.resourceType : undefined;
    const logs = await auditService.listLogs(page, limit, resourceType);
    sendSuccess(res, logs);
  })
);

export const adminRoutes = router;
