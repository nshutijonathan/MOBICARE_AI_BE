import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRoles } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { facilityService, insuranceService } from '../services';
import { contentTranslationService } from '../services/contentTranslation.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

const router = Router();

const searchFacilitiesQuerySchema = z.object({
  q: z.string().optional(),
  service: z.string().optional(),
  serviceCategory: z.string().optional(),
  facilityType: z
    .enum([
      'hospital',
      'clinic',
      'laboratory',
      'pharmacy',
      'specialist_center',
      'maternity',
      'other',
    ])
    .optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  insuranceProviderId: z.string().optional(),
  insuranceName: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(200).optional(),
  verificationStatus: z.enum(['verified', 'pending', 'unverified', 'demo']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});

const createFacilitySchema = z.object({
  facilityName: z.string().min(2).max(160),
  facilityType: z.enum([
    'hospital',
    'clinic',
    'laboratory',
    'pharmacy',
    'specialist_center',
    'maternity',
    'other',
  ]),
  description: z.string().max(1000).optional(),
  address: z.string().min(2).max(250),
  city: z.string().default('Kigali'),
  district: z.string().optional(),
  country: z.string().default('Rwanda'),
  location: z
    .object({
      type: z.literal('Point'),
      coordinates: z.tuple([z.number(), z.number()]),
    })
    .optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  website: z.string().url().optional(),
  is24Hours: z.boolean().optional(),
  isDemo: z.boolean().optional(),
});

const upsertFacilityServiceSchema = z.object({
  serviceId: z.string().min(1),
  availabilityStatus: z
    .enum(['available', 'limited', 'unavailable', 'by_appointment'])
    .optional(),
  price: z.number().min(0).optional(),
  priceMax: z.number().min(0).optional(),
  currency: z.string().max(10).optional(),
  priceNotes: z.string().max(300).optional(),
});

const upsertFacilityInsuranceSchema = z.object({
  insuranceProviderId: z.string().min(1),
  schemeName: z.string().min(1).max(120),
  networkStatus: z.enum(['participating', 'partial', 'unconfirmed']).optional(),
  coveredServiceIds: z.array(z.string()).optional(),
  coverageNotes: z.string().max(500).optional(),
  estimatedCopayPercent: z.number().min(0).max(100).optional(),
  priorAuthorisationRequired: z.boolean().optional(),
  authorisationInformation: z.string().max(500).optional(),
});

// Public discovery routes
router.get(
  '/',
  validate({ query: searchFacilitiesQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await facilityService.searchFacilities(req.query as any);
    result.items = await contentTranslationService.localize(result.items, req.lang || 'en');
    sendSuccess(res, result);
  })
);

router.get(
  '/services/catalog',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const services = await contentTranslationService.localize(
      await facilityService.listServices(q, category),
      req.lang || 'en'
    );
    sendSuccess(res, { services });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const details = await contentTranslationService.localize(
      await facilityService.getFacilityDetails(req.params.id),
      req.lang || 'en'
    );
    sendSuccess(res, details);
  })
);

// Facility admin / Platform admin management routes
router.post(
  '/',
  requireAuth,
  requireRoles('admin'),
  validate({ body: createFacilitySchema }),
  asyncHandler(async (req, res) => {
    const facility = await facilityService.createFacility(req.body, req.user!);
    sendSuccess(res, { facility }, 201);
  })
);

router.patch(
  '/:id',
  requireAuth,
  requireRoles('facility_admin', 'admin'),
  validate({ body: createFacilitySchema.partial() }),
  asyncHandler(async (req, res) => {
    const facility = await facilityService.updateFacility(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, { facility });
  })
);

router.put(
  '/:id/services',
  requireAuth,
  requireRoles('facility_admin', 'admin'),
  validate({ body: upsertFacilityServiceSchema }),
  asyncHandler(async (req, res) => {
    const { serviceId, ...payload } = req.body;
    const record = await facilityService.upsertFacilityService(
      req.params.id,
      serviceId,
      payload,
      req.user!
    );
    sendSuccess(res, { facilityService: record });
  })
);

router.put(
  '/:id/insurance',
  requireAuth,
  requireRoles('facility_admin', 'admin'),
  validate({ body: upsertFacilityInsuranceSchema }),
  asyncHandler(async (req, res) => {
    const record = await insuranceService.upsertFacilityInsurance(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, { facilityInsurance: record });
  })
);

export const facilityRoutes = router;
