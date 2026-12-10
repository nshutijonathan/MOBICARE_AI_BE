import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { validate } from '../middleware/validate.middleware';
import { UserModel } from '../models';
import { AuthUserPayload } from '../types/common';
import { asyncHandler } from '../utils/asyncHandler';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

const router = Router();

const demoUsers = {
  patient: 'patient@demo.mobicare.rw',
  pharmacy_admin: 'pharmacy@demo.mobicare.rw',
  rider: 'rider@demo.mobicare.rw',
} as const;

router.post(
  '/session',
  validate({ body: z.object({ role: z.enum(['patient', 'pharmacy_admin', 'rider']) }) }),
  asyncHandler(async (req, res) => {
    if (!env.demoMode) throw new ForbiddenError('Demo controls are turned off');
    const user = await UserModel.findOne({ email: demoUsers[req.body.role as keyof typeof demoUsers] });
    if (!user) throw new NotFoundError('That demo account has not been seeded yet');
    const payload: AuthUserPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      managedFacilityId: user.managedFacilityId?.toString(),
      managedPharmacyId: user.managedPharmacyId?.toString(),
    };
    const token = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
    sendSuccess(res, {
      token,
      user: {
        id: user._id.toString(),
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        location: user.location,
        managedFacilityId: user.managedFacilityId?.toString(),
        managedPharmacyId: user.managedPharmacyId?.toString(),
      },
    });
  })
);

export const demoRoutes = router;
