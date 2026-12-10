import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware';
import { uploadMedicalReport } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate.middleware';
import { reportScannerService } from '../services';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequestError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

const router = Router();

const demoScanBodySchema = z.object({
  consentGranted: z.boolean(),
});

// Public metadata list of the 3 fictional Fixathon demo sample reports
router.get('/demo-samples', (_req, res) => {
  sendSuccess(res, { samples: reportScannerService.getDemoSamples() });
});

// All private medical report endpoints require authentication
router.use(requireAuth);

router.post(
  '/upload',
  uploadMedicalReport.single('report'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new BadRequestError('A PDF or image file must be uploaded under field name "report"');
    }
    const consentGranted =
      req.body.consentGranted === true || req.body.consentGranted === 'true';

    const report = await reportScannerService.scanUploadedFile(
      req.user!.userId,
      req.file,
      consentGranted
    );
    sendSuccess(res, { report }, 201);
  })
);

router.post(
  '/demo/:sampleKey',
  validate({ body: demoScanBodySchema }),
  asyncHandler(async (req, res) => {
    const sampleKey = req.params.sampleKey as
      | 'demo_normal'
      | 'demo_out_of_range'
      | 'demo_unclear';
    const report = await reportScannerService.scanDemoSample(
      req.user!.userId,
      sampleKey,
      req.body.consentGranted
    );
    sendSuccess(res, { report }, 201);
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const result = await reportScannerService.listUserReports(req.user!.userId, page, limit);
    sendSuccess(res, result);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const report = await reportScannerService.getUserReport(req.user!.userId, req.params.id);
    sendSuccess(res, { report });
  })
);

// Private file download — strictly ownership-verified
router.get(
  '/:id/file',
  asyncHandler(async (req, res) => {
    const fileInfo = await reportScannerService.getPrivateFilePath(
      req.user!.userId,
      req.params.id
    );
    res.setHeader('Content-Type', fileInfo.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${fileInfo.originalFileName.replace(/"/g, '')}"`
    );
    res.sendFile(fileInfo.absPath);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await reportScannerService.deleteUserReport(
      req.user!.userId,
      req.params.id
    );
    sendSuccess(res, result);
  })
);

export const reportRoutes = router;
