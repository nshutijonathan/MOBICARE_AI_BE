import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRoles } from '../middleware/auth.middleware';
import { uploadPrescription } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';
import { orderService } from '../services/order.service';
import { contentTranslationService } from '../services/contentTranslation.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

const previewSchema = z.object({
  pharmacyId: z.string().min(1),
  medicineId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(10),
  fulfillmentMethod: z.enum(['pickup', 'delivery']),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
});

const createSchema = previewSchema.extend({
  deliveryAddress: z.string().max(500).optional(),
  deliveryNotes: z.string().max(500).optional(),
  deliveryLat: z.coerce.number().optional(),
  deliveryLng: z.coerce.number().optional(),
  contactPhone: z.string().min(7).max(30),
  consent: z.preprocess((value) => value === true || value === 'true', z.literal(true)),
});

const quoteSchema = z.object({
  items: z.array(z.object({ itemId: z.string().min(1), unitPrice: z.number().min(0) })).min(1),
  deliveryFee: z.number().min(0).optional(),
  eta: z.string().max(120).optional(),
  substitution: z
    .object({
      itemId: z.string().min(1),
      medicineId: z.string().min(1),
      unitPrice: z.number().min(0),
      reason: z.string().min(1).max(500),
    })
    .optional(),
});

router.get(
  '/medicines/categories',
  asyncHandler(async (req, res) => {
    const keys = await orderService.categories();
    const categories = await Promise.all(
      keys.map(async (key) => ({
        key,
        name: await contentTranslationService.label('medicine_category', key, req.lang || 'en', key),
      }))
    );
    sendSuccess(res, { categories });
  })
);

router.get(
  '/medicines/:medicineId',
  asyncHandler(async (req, res) => {
    sendSuccess(res, await orderService.medicineOffers(req.params.medicineId));
  })
);

router.post(
  '/preview',
  validate({ body: previewSchema }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await orderService.preview(req.body));
  })
);

router.post(
  '/',
  requireAuth,
  uploadPrescription.single('prescription'),
  validate({ body: createSchema }),
  asyncHandler(async (req, res) => {
    const order = await orderService.create(req.user!, req.body, req.file);
    sendSuccess(res, { order }, 201);
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    sendSuccess(res, { orders: await orderService.list(req.user!) });
  })
);

router.get(
  '/riders',
  requireAuth,
  requireRoles('pharmacy_admin', 'admin', 'rider'),
  asyncHandler(async (req, res) => {
    sendSuccess(res, { riders: await orderService.listRiders(req.user!) });
  })
);

router.post(
  '/demo/step',
  asyncHandler(async (_req, res) => {
    sendSuccess(res, { order: await orderService.demoStep() });
  })
);

router.get(
  '/:orderId',
  requireAuth,
  asyncHandler(async (req, res) => {
    sendSuccess(res, { order: await orderService.get(req.params.orderId, req.user!) });
  })
);

router.get(
  '/:orderId/prescription',
  requireAuth,
  asyncHandler(async (req, res) => {
    const filePath = await orderService.prescriptionFile(req.params.orderId, req.user!);
    res.setHeader('Content-Disposition', 'inline');
    res.type(path.extname(filePath));
    fs.createReadStream(filePath).pipe(res);
  })
);

router.post(
  '/:orderId/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    sendSuccess(res, { order: await orderService.cancel(req.params.orderId, req.user!) });
  })
);

router.post(
  '/:orderId/accept-quote',
  requireAuth,
  asyncHandler(async (req, res) => {
    sendSuccess(res, { order: await orderService.acceptQuote(req.params.orderId, req.user!) });
  })
);

router.post(
  '/:orderId/items/:itemId/substitution',
  requireAuth,
  validate({ body: z.object({ decision: z.enum(['accepted', 'declined']) }) }),
  asyncHandler(async (req, res) => {
    const order = await orderService.decideSubstitution(
      req.params.orderId,
      req.params.itemId,
      req.body.decision,
      req.user!
    );
    sendSuccess(res, { order });
  })
);

router.post(
  '/:orderId/rating',
  requireAuth,
  validate({
    body: z.object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().max(500).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, {
      order: await orderService.rate(req.params.orderId, req.body.rating, req.body.comment, req.user!),
    });
  })
);

router.post(
  '/:orderId/prescription-review',
  requireAuth,
  requireRoles('pharmacy_admin', 'admin'),
  validate({
    body: z.object({
      decision: z.enum(['approved', 'rejected']),
      reason: z.string().max(500).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const order = await orderService.reviewPrescription(
      req.params.orderId,
      req.body.decision,
      req.body.reason,
      req.user!
    );
    sendSuccess(res, { order });
  })
);

router.post(
  '/:orderId/quote',
  requireAuth,
  requireRoles('pharmacy_admin', 'admin'),
  validate({ body: quoteSchema }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, { order: await orderService.sendQuote(req.params.orderId, req.body, req.user!) });
  })
);

router.post(
  '/:orderId/decline',
  requireAuth,
  requireRoles('pharmacy_admin', 'admin'),
  validate({ body: z.object({ reason: z.string().min(1).max(500) }) }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, { order: await orderService.decline(req.params.orderId, req.body.reason, req.user!) });
  })
);

router.post(
  '/:orderId/advance',
  requireAuth,
  requireRoles('pharmacy_admin', 'admin'),
  validate({
    body: z.object({
      action: z.enum(['start_preparing', 'mark_ready', 'assign_rider', 'picked_up']),
      riderId: z.string().optional(),
      handoverCode: z.string().optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, { order: await orderService.advance(req.params.orderId, req.body.action, req.user!, req.body) });
  })
);

router.post(
  '/:orderId/rider',
  requireAuth,
  requireRoles('rider', 'admin'),
  validate({
    body: z.object({
      action: z.enum(['picked_up', 'delivered', 'failed']),
      handoverCode: z.string().optional(),
      reason: z.string().max(500).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, {
      order: await orderService.riderAction(req.params.orderId, req.body.action, req.user!, req.body),
    });
  })
);

router.post(
  '/:orderId/location',
  requireAuth,
  requireRoles('rider'),
  validate({ body: z.object({ lat: z.number(), lng: z.number() }) }),
  asyncHandler(async (req, res) => {
    sendSuccess(res, {
      location: await orderService.updateLocation(req.params.orderId, req.body.lat, req.body.lng, req.user!),
    });
  })
);

export const orderRoutes = router;
