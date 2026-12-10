import {
  AppointmentModel,
  FacilityModel,
  InsuranceProviderModel,
  MedicalReportModel,
  MedicineRequestModel,
  PharmacyModel,
  UserModel,
} from '../models';
import { facilityRepo, insuranceRepo, userRepo } from '../repos';
import { AuthUserPayload, VerificationStatus } from '../types/common';
import { NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

export const adminService = {
  async getOverview() {
    const [
      totalUsers,
      totalFacilities,
      pendingVerifications,
      totalPharmacies,
      totalInsuranceProviders,
      pendingAppointments,
      pendingMedicineRequests,
      totalReportsScanned,
    ] = await Promise.all([
      UserModel.countDocuments(),
      FacilityModel.countDocuments(),
      FacilityModel.countDocuments({ verificationStatus: { $in: ['pending', 'unverified'] } }),
      PharmacyModel.countDocuments(),
      InsuranceProviderModel.countDocuments(),
      AppointmentModel.countDocuments({ requestStatus: 'pending' }),
      MedicineRequestModel.countDocuments({
        requestStatus: { $in: ['pending', 'prescription_review'] },
      }),
      MedicalReportModel.countDocuments(),
    ]);

    return {
      metrics: {
        totalUsers,
        totalFacilities,
        pendingVerifications,
        totalPharmacies,
        totalInsuranceProviders,
        pendingAppointments,
        pendingMedicineRequests,
        totalReportsScanned,
      },
    };
  },

  async getVerificationQueue(page = 1, limit = 20) {
    return facilityRepo.search({
      verificationStatus: 'pending',
      page,
      limit,
    });
  },

  async updateFacilityVerification(
    facilityId: string,
    verificationStatus: VerificationStatus,
    actor: AuthUserPayload
  ) {
    const updated = await facilityRepo.updateById(facilityId, {
      verificationStatus,
      lastVerifiedAt: verificationStatus === 'verified' ? new Date() : undefined,
      isDemo: verificationStatus === 'demo',
    });

    if (!updated) {
      throw new NotFoundError('Facility not found');
    }

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FACILITY_VERIFICATION_UPDATED',
      resourceType: 'Facility',
      resourceId: facilityId,
      metadata: { verificationStatus },
    });

    return updated;
  },

  async listUsers(page = 1, limit = 20, role?: string) {
    const filter = role ? { role } : {};
    return userRepo.list(filter, page, limit);
  },

  async createInsuranceProvider(
    input: {
      providerName: string;
      shortCode: string;
      description?: string;
      schemes?: string[];
      contactInformation?: { phone?: string; email?: string; website?: string };
      verificationStatus?: VerificationStatus;
      isDemo?: boolean;
    },
    actor: AuthUserPayload
  ) {
    const created = await insuranceRepo.createProvider(input);
    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'INSURANCE_PROVIDER_CREATED',
      resourceType: 'InsuranceProvider',
      resourceId: created._id.toString(),
    });
    return created;
  },
};
