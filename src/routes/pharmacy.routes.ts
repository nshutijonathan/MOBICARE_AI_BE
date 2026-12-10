import path from 'path';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth, requireRoles } from '../middleware/auth.middleware';
import { uploadPrescription } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';
import { pharmacyService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

const medicineSearchQuerySchema = z.object({
  q: z.string().optional(),
  prescriptionRequired: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  inStockOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  deliveryOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

const createMedicineRequestSchema = z.object({
  pharmacyId: z.string().min(1),
  medicineId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
  fulfillmentMethod: z.enum(['collection', 'delivery']),
  deliveryAddress: z.string().max(500).optional(),
  contactPhone: z.string().min(7).max(30),
  notes: z.string().max(1000).optional(),
});

const updateMedicineRequestStatusSchema = z.object({
  requestStatus: z.enum([
    'pending',
    'prescription_review',
    'confirmed',
    'ready_for_collection',
    'out_for_delivery',
    'completed',
    'declined',
    'cancelled',
  ]),
  prescriptionVerified: z.boolean().optional(),
  pharmacyResponseNote: z.string().max(1000).optional(),
});

const upsertInventorySchema = z.object({
  medicineId: z.string().min(1),
  price: z.number().min(0),
  stockStatus: z.enum(['in_stock', 'low_stock', 'out_of_stock', 'call_to_confirm']),
  quantity: z.number().int().min(0).optional(),
  packDetails: z.string().max(200).optional(),
});

// Public discovery
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const deliveryAvailable =
      req.query.deliveryAvailable === 'true'
        ? true
        : req.query.deliveryAvailable === 'false'
          ? false
          : undefined;
    const result = await pharmacyService.listPharmacies(deliveryAvailable);
    sendSuccess(res, result);
  })
);

router.get(
  '/medicines/search',
  validate({ query: medicineSearchQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await pharmacyService.searchMedicines(req.query as any);
    sendSuccess(res, result);
  })
);

// Medicine requests (authenticated) — placed before /:id so path doesn't collide
router.post(
  '/requests',
  requireAuth,
  uploadPrescription.single('prescription'),
  validate({ body: createMedicineRequestSchema }),
  asyncHandler(async (req, res) => {
    const prescriptionFileRef = req.file
      ? path.relative(env.uploadDirAbsolute, req.file.path)
      : undefined;

    const result = await pharmacyService.createMedicineRequest(req.user!.userId, {
      ...req.body,
      prescriptionFileRef,
    });
    sendSuccess(res, result, 201);
  })
);

router.get(
  '/requests',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const result = await pharmacyService.listMedicineRequests(
      req.user!,
      page,
      limit,
      status
    );
    sendSuccess(res, result);
  })
);

router.patch(
  '/requests/:requestId/status',
  requireAuth,
  validate({ body: updateMedicineRequestStatusSchema }),
  asyncHandler(async (req, res) => {
    const updated = await pharmacyService.updateMedicineRequestStatus(
      req.params.requestId,
      req.body,
      req.user!
    );
    sendSuccess(res, { request: updated });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const details = await pharmacyService.getPharmacyDetails(req.params.id);
    sendSuccess(res, details);
  })
);

router.put(
  '/:id/inventory',
  requireAuth,
  requireRoles('pharmacy_admin', 'admin'),
  validate({ body: upsertInventorySchema }),
  asyncHandler(async (req, res) => {
    const { medicineId, ...data } = req.body;
    const item = await pharmacyService.upsertInventory(
      req.params.id,
      medicineId,
      data,
      req.user!
    );
    sendSuccess(res, { inventoryItem: item });
  })
);

export const pharmacyRoutes = router;
