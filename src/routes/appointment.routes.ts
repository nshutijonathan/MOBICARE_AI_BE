import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { appointmentService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

router.use(requireAuth);

const createAppointmentSchema = z.object({
  facilityId: z.string().min(1),
  serviceId: z.string().min(1),
  insuranceProviderId: z.string().optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  preferredTime: z.string().min(3).max(20),
  contactPhone: z.string().min(7).max(30),
  notes: z.string().max(1000).optional(),
});

const updateAppointmentStatusSchema = z.object({
  requestStatus: z.enum([
    'pending',
    'confirmed',
    'declined',
    'rescheduled',
    'cancelled',
    'completed',
  ]),
  facilityResponseNote: z.string().max(1000).optional(),
  proposedDate: z.string().optional(),
  proposedTime: z.string().optional(),
});

router.post(
  '/',
  validate({ body: createAppointmentSchema }),
  asyncHandler(async (req, res) => {
    const result = await appointmentService.createRequest(req.user!.userId, req.body);
    sendSuccess(res, result, 201);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const result = await appointmentService.listRequests(req.user!, page, limit, status);
    sendSuccess(res, result);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.getById(req.params.id, req.user!);
    sendSuccess(res, { appointment });
  })
);

router.patch(
  '/:id/status',
  validate({ body: updateAppointmentStatusSchema }),
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.updateStatus(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, { appointment });
  })
);

export const appointmentRoutes = router;
