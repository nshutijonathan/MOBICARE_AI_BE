import fs from 'fs';
import path from 'path';
import { Types } from 'mongoose';
import { env } from '../config/env';
import {
  aiConversationRepo,
  appointmentRepo,
  facilityRepo,
  insuranceRepo,
  medicalReportRepo,
  medicineRepo,
  userRepo,
} from '../repos';
import { NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

export interface UpdateProfileInput {
  fullName?: string;
  phone?: string;
  preferredLanguage?: 'en' | 'rw' | 'fr';
  location?: {
    city?: string;
    district?: string;
    address?: string;
    coordinates?: { lat: number; lng: number };
  };
  privacyConsent?: {
    medicalReportProcessing?: boolean;
    saveVoiceTranscripts?: boolean;
  };
}

export const userService = {
  async getProfile(userId: string) {
    const user = await userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    const insurances = await insuranceRepo.findUserInsurances(userId);
    return {
      user,
      insurances,
    };
  },

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const update: Record<string, unknown> = {};
    if (input.fullName !== undefined) update.fullName = input.fullName;
    if (input.phone !== undefined) update.phone = input.phone;
    if (input.preferredLanguage !== undefined) update.preferredLanguage = input.preferredLanguage;
    if (input.location !== undefined) update.location = input.location;
    if (input.privacyConsent !== undefined) {
      if (input.privacyConsent.medicalReportProcessing !== undefined) {
        update['privacyConsent.medicalReportProcessing'] = input.privacyConsent.medicalReportProcessing;
      }
      if (input.privacyConsent.saveVoiceTranscripts !== undefined) {
        update['privacyConsent.saveVoiceTranscripts'] = input.privacyConsent.saveVoiceTranscripts;
      }
      update['privacyConsent.consentUpdatedAt'] = new Date();
    }

    const updated = await userRepo.updateById(userId, { $set: update });
    if (!updated) {
      throw new NotFoundError('User not found');
    }
    return updated;
  },

  async toggleSavedFacility(userId: string, facilityId: string) {
    const facility = await facilityRepo.findById(facilityId);
    if (!facility) {
      throw new NotFoundError('Facility not found');
    }

    const user = await userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const alreadySaved = user.savedFacilities.some(
      (f) => f._id?.toString() === facilityId || f.toString() === facilityId
    );

    const updated = await userRepo.updateById(
      userId,
      alreadySaved
        ? { $pull: { savedFacilities: new Types.ObjectId(facilityId) } }
        : { $addToSet: { savedFacilities: new Types.ObjectId(facilityId) } }
    );

    return {
      saved: !alreadySaved,
      savedFacilities: updated?.savedFacilities ?? [],
    };
  },

  async getDashboardSummary(userId: string) {
    const [user, insurances, appointments, medicineRequests, reports] = await Promise.all([
      userRepo.findById(userId),
      insuranceRepo.findUserInsurances(userId),
      appointmentRepo.list({ userId: new Types.ObjectId(userId) }, 1, 5),
      medicineRepo.listRequests({ userId: new Types.ObjectId(userId) }, 1, 5),
      medicalReportRepo.listByUser(userId, 1, 5),
    ]);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      welcomeMessage: 'How can we help you access healthcare today?',
      savedFacilities: user.savedFacilities,
      insurances,
      upcomingAppointments: appointments.items,
      activeMedicineRequests: medicineRequests.items,
      recentReports: reports.items,
    };
  },

  async deleteAccount(userId: string) {
    // Part 11.1: Allow users to request deletion of their personal health information
    const deletedReports = await medicalReportRepo.deleteAllForUser(userId);
    for (const report of deletedReports) {
      if (report.fileReference) {
        const absPath = path.join(env.uploadDirAbsolute, report.fileReference);
        if (fs.existsSync(absPath)) {
          fs.unlinkSync(absPath);
        }
      }
    }

    await Promise.all([
      insuranceRepo.deleteAllForUser(userId),
      aiConversationRepo.deleteConversationsForUser(userId),
    ]);

    const deleted = await userRepo.deleteById(userId);
    if (!deleted) {
      throw new NotFoundError('User not found');
    }

    await auditService.log({
      actorId: userId,
      actorRole: deleted.role,
      action: 'USER_ACCOUNT_DELETED',
      resourceType: 'User',
      resourceId: userId,
    });

    return { deleted: true };
  },
};
