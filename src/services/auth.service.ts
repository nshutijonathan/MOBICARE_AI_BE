import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { IUser } from '../models';
import { userRepo } from '../repos';
import { AuthUserPayload } from '../types/common';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';
import { auditService } from './audit.service';

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  preferredLanguage?: 'en' | 'rw' | 'fr';
  location?: {
    city?: string;
    district?: string;
    address?: string;
  };
  privacyConsent?: {
    medicalReportProcessing?: boolean;
    saveVoiceTranscripts?: boolean;
  };
}

export interface LoginInput {
  email: string;
  password: string;
}

function signToken(user: IUser): string {
  const payload: AuthUserPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    managedFacilityId: user.managedFacilityId?.toString(),
    managedPharmacyId: user.managedPharmacyId?.toString(),
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function sanitizeUser(user: IUser) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    preferredLanguage: user.preferredLanguage,
    location: user.location,
    savedFacilities: user.savedFacilities,
    managedFacilityId: user.managedFacilityId?.toString(),
    managedPharmacyId: user.managedPharmacyId?.toString(),
    privacyConsent: user.privacyConsent,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await userRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await userRepo.create({
      fullName: input.fullName,
      email: input.email.toLowerCase().trim(),
      passwordHash,
      phone: input.phone,
      role: 'patient',
      preferredLanguage: input.preferredLanguage ?? 'en',
      location: input.location ?? { city: 'Kigali' },
      privacyConsent: {
        medicalReportProcessing: Boolean(input.privacyConsent?.medicalReportProcessing),
        saveVoiceTranscripts: Boolean(input.privacyConsent?.saveVoiceTranscripts),
        consentUpdatedAt: input.privacyConsent ? new Date() : undefined,
      },
    });

    const token = signToken(user);

    await auditService.log({
      actorId: user._id,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      resourceType: 'User',
      resourceId: user._id.toString(),
    });

    return {
      token,
      user: sanitizeUser(user),
    };
  },

  async login(input: LoginInput) {
    const user = await userRepo.findByEmail(input.email, true);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = signToken(user);

    await auditService.log({
      actorId: user._id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      resourceType: 'User',
      resourceId: user._id.toString(),
    });

    return {
      token,
      user: sanitizeUser(user),
    };
  },

  async getMe(userId: string) {
    const user = await userRepo.findById(userId);
    if (!user || !user.isActive) {
      throw new NotFoundError('User not found');
    }
    return sanitizeUser(user);
  },
};
