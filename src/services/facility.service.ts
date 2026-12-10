import { Types } from 'mongoose';
import { IFacility } from '../models';
import { facilityRepo, insuranceRepo, pharmacyRepo, serviceRepo } from '../repos';
import { AuthUserPayload, FacilityType, VerificationStatus } from '../types/common';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

export interface SearchFacilitiesQuery {
  q?: string;
  service?: string; // service name, slug, or ObjectId
  serviceCategory?: string;
  facilityType?: FacilityType;
  city?: string;
  district?: string;
  insuranceProviderId?: string;
  insuranceName?: string;
  minPrice?: number;
  maxPrice?: number;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  verificationStatus?: VerificationStatus;
  page?: number;
  limit?: number;
}

function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function intersectObjectIds(a: Types.ObjectId[], b: Types.ObjectId[]): Types.ObjectId[] {
  const setB = new Set(b.map((id) => id.toString()));
  return a.filter((id) => setB.has(id.toString()));
}

export const facilityService = {
  async searchFacilities(params: SearchFacilitiesQuery) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(50, Math.max(1, params.limit ?? 12));

    let constrainedFacilityIds: Types.ObjectId[] | undefined;
    let matchedServiceIds: Types.ObjectId[] = [];
    let resolvedInsuranceProviderId: Types.ObjectId | undefined;

    // 1. Service filter (by ObjectId, slug/name/keywords, or category)
    if (params.service || params.serviceCategory) {
      if (params.service && Types.ObjectId.isValid(params.service)) {
        matchedServiceIds = [new Types.ObjectId(params.service)];
      } else {
        const services = await serviceRepo.findMatching(params.service, params.serviceCategory);
        matchedServiceIds = services.map((s) => s._id as Types.ObjectId);
      }

      if (matchedServiceIds.length === 0) {
        return {
          items: [],
          pagination: { page, limit, total: 0, totalPages: 1 },
          appliedFilters: params,
          verificationNotice:
            'No matching services were found in the MobiCare directory. Try broadening your search.',
        };
      }

      const serviceFacilityIds = await facilityRepo.findFacilityIdsByServiceIds(
        matchedServiceIds,
        params.minPrice,
        params.maxPrice
      );
      constrainedFacilityIds = serviceFacilityIds;
    } else if (typeof params.minPrice === 'number' || typeof params.maxPrice === 'number') {
      constrainedFacilityIds = await facilityRepo.findFacilityIdsByPriceRange(
        params.minPrice,
        params.maxPrice
      );
    }

    // 2. Insurance filter (by providerId or provider name/code)
    if (params.insuranceProviderId || params.insuranceName) {
      if (params.insuranceProviderId && Types.ObjectId.isValid(params.insuranceProviderId)) {
        resolvedInsuranceProviderId = new Types.ObjectId(params.insuranceProviderId);
      } else if (params.insuranceName) {
        const provider = await insuranceRepo.findProviderByNameOrCode(params.insuranceName);
        if (provider) {
          resolvedInsuranceProviderId = provider._id as Types.ObjectId;
        } else {
          return {
            items: [],
            pagination: { page, limit, total: 0, totalPages: 1 },
            appliedFilters: params,
            verificationNotice: `Insurance provider "${params.insuranceName}" was not found in our directory.`,
          };
        }
      }

      if (resolvedInsuranceProviderId) {
        const insuranceFacilityIds = await facilityRepo.findFacilityIdsByInsuranceProvider(
          resolvedInsuranceProviderId,
          matchedServiceIds
        );
        constrainedFacilityIds = constrainedFacilityIds
          ? intersectObjectIds(constrainedFacilityIds, insuranceFacilityIds)
          : insuranceFacilityIds;
      }
    }

    if (constrainedFacilityIds && constrainedFacilityIds.length === 0) {
      return {
        items: [],
        pagination: { page, limit, total: 0, totalPages: 1 },
        appliedFilters: params,
        verificationNotice:
          'No facilities matched all selected filters. Try removing a filter or checking unverified options.',
      };
    }

    const searchResult = await facilityRepo.search({
      q: params.q,
      facilityType: params.facilityType,
      city: params.city,
      district: params.district,
      verificationStatus: params.verificationStatus,
      facilityIds: constrainedFacilityIds,
      lat: params.lat,
      lng: params.lng,
      radiusKm: params.radiusKm,
      page,
      limit,
    });

    const facilityIds = searchResult.items.map((f) => f._id as Types.ObjectId);
    const [allFacilityServices, allFacilityInsurances] = await Promise.all([
      facilityRepo.findServicesForFacilities(facilityIds),
      facilityRepo.findInsurancesForFacilities(facilityIds),
    ]);

    const servicesByFacility = new Map<string, typeof allFacilityServices>();
    for (const fsItem of allFacilityServices) {
      const key = fsItem.facilityId.toString();
      const list = servicesByFacility.get(key) ?? [];
      list.push(fsItem);
      servicesByFacility.set(key, list);
    }

    const insurancesByFacility = new Map<string, typeof allFacilityInsurances>();
    for (const fiItem of allFacilityInsurances) {
      const key = fiItem.facilityId.toString();
      const list = insurancesByFacility.get(key) ?? [];
      list.push(fiItem);
      insurancesByFacility.set(key, list);
    }

    const enrichedItems = searchResult.items.map((facility) => {
      const fid = facility._id.toString();
      const coords = facility.location?.coordinates;
      const distanceKm =
        typeof params.lat === 'number' &&
        typeof params.lng === 'number' &&
        coords &&
        coords.length === 2
          ? haversineDistanceKm(params.lat, params.lng, coords[1], coords[0])
          : null;

      const services = (servicesByFacility.get(fid) ?? []).map((fsItem) => ({
        service: fsItem.serviceId,
        availabilityStatus: fsItem.availabilityStatus,
        price: fsItem.price,
        priceMax: fsItem.priceMax,
        currency: fsItem.currency,
        priceNotes: fsItem.priceNotes,
        lastUpdatedAt: fsItem.lastUpdatedAt,
        isDemo: fsItem.isDemo,
      }));

      const acceptedInsurances = (insurancesByFacility.get(fid) ?? []).map((fiItem) => {
        const coveredIds = new Set(
          (fiItem.coveredServiceIds ?? []).map((s: any) =>
            s?._id ? s._id.toString() : s.toString()
          )
        );
        const requestedServiceCovered =
          matchedServiceIds.length > 0
            ? matchedServiceIds.some((sid) => coveredIds.has(sid.toString()))
            : null;

        return {
          provider: fiItem.insuranceProviderId,
          schemeName: fiItem.schemeName,
          networkStatus: fiItem.networkStatus,
          coveredServices: fiItem.coveredServiceIds,
          requestedServiceExplicitlyListedAsCovered: requestedServiceCovered,
          estimatedCopayPercent: fiItem.estimatedCopayPercent,
          priorAuthorisationRequired: fiItem.priorAuthorisationRequired,
          authorisationInformation: fiItem.authorisationInformation,
          coverageNotes: fiItem.coverageNotes,
          verificationStatus: fiItem.verificationStatus,
          lastVerifiedAt: fiItem.lastVerifiedAt,
          isDemo: fiItem.isDemo,
        };
      });

      return {
        ...facility.toObject(),
        distanceKm,
        services,
        acceptedInsurances,
        mapUrl:
          coords && coords.length === 2
            ? `https://www.google.com/maps/search/?api=1&query=${coords[1]},${coords[0]}`
            : null,
      };
    });

    return {
      items: enrichedItems,
      pagination: searchResult.pagination,
      verificationNotice:
        'Facility prices, availability, and insurance coverage are subject to confirmation directly with the facility or insurer. Demo records are clearly marked as fictional.',
    };
  },

  async getFacilityDetails(facilityId: string) {
    const facility = await facilityRepo.findById(facilityId);
    if (!facility) {
      throw new NotFoundError('Healthcare facility not found');
    }

    const [services, acceptedInsurances, pharmacyProfile] = await Promise.all([
      facilityRepo.findServicesForFacility(facilityId),
      insuranceRepo.findFacilityInsurancesByFacility(facilityId),
      pharmacyRepo.findByFacilityId(facilityId),
    ]);

    const coords = facility.location?.coordinates;

    return {
      facility,
      services,
      acceptedInsurances,
      pharmacyProfile,
      mapUrl:
        coords && coords.length === 2
          ? `https://www.google.com/maps/search/?api=1&query=${coords[1]},${coords[0]}`
          : null,
      verificationNotice:
        facility.isDemo || facility.verificationStatus === 'demo'
          ? 'Fictional Fixathon demonstration listing. Do not rely on this record for real-world clinical or insurance decisions.'
          : 'Always confirm current service availability, pricing, and individual insurance eligibility directly with the facility.',
    };
  },

  async createFacility(data: Partial<IFacility>, actor: AuthUserPayload) {
    const facility = await facilityRepo.create(data);
    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FACILITY_CREATED',
      resourceType: 'Facility',
      resourceId: facility._id.toString(),
    });
    return facility;
  },

  async updateFacility(facilityId: string, data: Partial<IFacility>, actor: AuthUserPayload) {
    if (
      actor.role === 'facility_admin' &&
      actor.managedFacilityId !== facilityId
    ) {
      throw new ForbiddenError('You can only update your assigned healthcare facility');
    }

    const updated = await facilityRepo.updateById(facilityId, data);
    if (!updated) {
      throw new NotFoundError('Healthcare facility not found');
    }

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FACILITY_UPDATED',
      resourceType: 'Facility',
      resourceId: facilityId,
    });

    return updated;
  },

  async upsertFacilityService(
    facilityId: string,
    serviceId: string,
    data: {
      availabilityStatus?: 'available' | 'limited' | 'unavailable' | 'by_appointment';
      price?: number;
      priceMax?: number;
      currency?: string;
      priceNotes?: string;
    },
    actor: AuthUserPayload
  ) {
    if (actor.role === 'facility_admin' && actor.managedFacilityId !== facilityId) {
      throw new ForbiddenError('You can only manage services for your assigned facility');
    }

    const [facility, service] = await Promise.all([
      facilityRepo.findById(facilityId),
      serviceRepo.findById(serviceId),
    ]);
    if (!facility) throw new NotFoundError('Facility not found');
    if (!service) throw new NotFoundError('Service not found');

    const record = await facilityRepo.upsertFacilityService(facilityId, serviceId, data);

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'FACILITY_SERVICE_UPSERTED',
      resourceType: 'FacilityService',
      resourceId: record._id.toString(),
      metadata: { facilityId, serviceId },
    });

    return record;
  },

  async listServices(q?: string, category?: string) {
    return serviceRepo.findMatching(q, category);
  },
};
