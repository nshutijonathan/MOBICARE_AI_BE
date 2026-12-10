import { Types } from 'mongoose';
import { insuranceRepo, serviceRepo } from '../repos';
import { AuthUserPayload } from '../types/common';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

export const insuranceService = {
  async listProviders() {
    const providers = await insuranceRepo.listProviders();
    return {
      providers,
      verificationNotice:
        'Insurance network records marked as demo are fictional sample data for the Kigali Fixathon.',
    };
  },

  async getUserInsurances(userId: string) {
    return insuranceRepo.findUserInsurances(userId);
  },

  async saveUserInsurance(
    userId: string,
    input: {
      insuranceProviderId: string;
      schemeName: string;
      memberReference?: string;
      isPrimary?: boolean;
    }
  ) {
    const provider = await insuranceRepo.findProviderById(input.insuranceProviderId);
    if (!provider) {
      throw new NotFoundError('Insurance provider not found');
    }

    if (input.isPrimary !== false) {
      await insuranceRepo.clearPrimaryForUser(userId);
    }

    return insuranceRepo.createUserInsurance({
      userId: new Types.ObjectId(userId),
      insuranceProviderId: new Types.ObjectId(input.insuranceProviderId),
      schemeName: input.schemeName,
      memberReference: input.memberReference,
      isPrimary: input.isPrimary ?? true,
      verificationStatus: 'unverified',
    });
  },

  async deleteUserInsurance(userId: string, recordId: string) {
    const deleted = await insuranceRepo.deleteUserInsurance(recordId, userId);
    if (!deleted) {
      throw new NotFoundError('Saved insurance record not found');
    }
    return { deleted: true };
  },

  /**
   * Part 3.3 Critical Insurance Distinction:
   * Clearly separates network participation, service-level coverage,
   * prior authorisation, and patient-specific eligibility confirmation.
   */
  async matchFacilitiesByInsurance(params: {
    insuranceProviderId?: string;
    insuranceName?: string;
    schemeName?: string;
    serviceQuery?: string;
    city?: string;
  }) {
    let provider = params.insuranceProviderId
      ? await insuranceRepo.findProviderById(params.insuranceProviderId)
      : null;

    if (!provider && params.insuranceName) {
      provider = await insuranceRepo.findProviderByNameOrCode(params.insuranceName);
    }

    if (!provider) {
      throw new NotFoundError('Insurance provider not found');
    }

    const matchedServices = params.serviceQuery
      ? await serviceRepo.findMatching(params.serviceQuery)
      : [];
    const matchedServiceIds = new Set(matchedServices.map((s) => s._id.toString()));

    const records = await insuranceRepo.findFacilityInsurancesByProvider(
      provider._id as Types.ObjectId,
      params.schemeName
    );

    const matches = records
      .filter((r) => {
        const fac = r.facilityId as any;
        if (!fac) return false;
        if (params.city) {
          return (
            fac.city?.toLowerCase().includes(params.city.toLowerCase()) ||
            fac.district?.toLowerCase().includes(params.city.toLowerCase())
          );
        }
        return true;
      })
      .map((record) => {
        const fac = record.facilityId as any;
        const coveredList = (record.coveredServiceIds ?? []) as any[];
        const coveredIds = new Set(coveredList.map((s) => s._id?.toString() ?? s.toString()));
        const requestedServiceCovered =
          matchedServiceIds.size > 0
            ? Array.from(matchedServiceIds).some((id) => coveredIds.has(id))
            : null;

        return {
          facility: {
            id: fac._id,
            facilityName: fac.facilityName,
            facilityType: fac.facilityType,
            address: fac.address,
            city: fac.city,
            district: fac.district,
            phone: fac.phone,
            verificationStatus: fac.verificationStatus,
            isDemo: fac.isDemo,
          },
          insuranceMatch: {
            providerName: provider!.providerName,
            schemeName: record.schemeName,
            facilityParticipatesInNetwork: record.networkStatus !== 'unconfirmed',
            networkStatus: record.networkStatus,
            coveredServicesListed: coveredList,
            requestedServiceListedAsCovered: requestedServiceCovered,
            individualEligibilityConfirmed: false,
            priorAuthorisationRequired: record.priorAuthorisationRequired,
            authorisationInformation: record.authorisationInformation,
            estimatedCopayPercent: record.estimatedCopayPercent,
            coverageNotes: record.coverageNotes,
            verificationStatus: record.verificationStatus,
            lastVerifiedAt: record.lastVerifiedAt,
            isDemo: record.isDemo,
          },
        };
      });

    return {
      provider,
      matchedServices,
      matches,
      coverageDisclaimer:
        'A facility participating in an insurance network does not guarantee every service or individual claim is covered. Please contact the facility or insurer directly to verify personal eligibility, prior authorisation, and final payable amount.',
    };
  },

  async upsertFacilityInsurance(
    facilityId: string,
    input: {
      insuranceProviderId: string;
      schemeName: string;
      networkStatus?: 'participating' | 'partial' | 'unconfirmed';
      coveredServiceIds?: string[];
      coverageNotes?: string;
      estimatedCopayPercent?: number;
      priorAuthorisationRequired?: boolean;
      authorisationInformation?: string;
    },
    actor: AuthUserPayload
  ) {
    if (actor.role === 'facility_admin' && actor.managedFacilityId !== facilityId) {
      throw new ForbiddenError('You can only update insurance mappings for your assigned facility');
    }

    const updated = await insuranceRepo.upsertFacilityInsurance(
      facilityId,
      input.insuranceProviderId,
      input.schemeName,
      {
        networkStatus: input.networkStatus ?? 'participating',
        coveredServiceIds: (input.coveredServiceIds ?? []).map((id) => new Types.ObjectId(id)),
        coverageNotes: input.coverageNotes,
        estimatedCopayPercent: input.estimatedCopayPercent,
        priorAuthorisationRequired: input.priorAuthorisationRequired ?? false,
        authorisationInformation: input.authorisationInformation,
        lastVerifiedAt: new Date(),
      }
    );

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FACILITY_INSURANCE_UPSERTED',
      resourceType: 'FacilityInsurance',
      resourceId: updated._id.toString(),
    });

    return updated;
  },
};
