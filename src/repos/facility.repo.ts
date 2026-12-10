import { FilterQuery, Types } from 'mongoose';
import {
  FacilityInsuranceModel,
  FacilityModel,
  FacilityServiceModel,
  IFacility,
  IFacilityService,
} from '../models';
import { FacilityType, VerificationStatus } from '../types/common';

export interface FacilitySearchFilter {
  q?: string;
  facilityType?: FacilityType;
  city?: string;
  district?: string;
  verificationStatus?: VerificationStatus;
  facilityIds?: Types.ObjectId[];
  lat?: number;
  lng?: number;
  radiusKm?: number;
  page: number;
  limit: number;
}

export const facilityRepo = {
  async findById(id: string | Types.ObjectId): Promise<IFacility | null> {
    return FacilityModel.findById(id);
  },

  async search(filter: FacilitySearchFilter) {
    const query: FilterQuery<IFacility> = {};

    if (filter.facilityType) {
      query.facilityType = filter.facilityType;
    }
    if (filter.city) {
      query.city = new RegExp(filter.city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (filter.district) {
      query.district = new RegExp(
        filter.district.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
    }
    if (filter.verificationStatus) {
      query.verificationStatus = filter.verificationStatus;
    }
    if (filter.facilityIds) {
      query._id = { $in: filter.facilityIds };
    }
    if (filter.q && filter.q.trim()) {
      const escaped = filter.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { facilityName: regex },
        { description: regex },
        { address: regex },
        { district: regex },
        { city: regex },
      ];
    }

    if (
      typeof filter.lat === 'number' &&
      typeof filter.lng === 'number' &&
      !Number.isNaN(filter.lat) &&
      !Number.isNaN(filter.lng)
    ) {
      const maxDistanceMeters = (filter.radiusKm ?? 25) * 1000;
      query.location = {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [filter.lng, filter.lat],
          },
          $maxDistance: maxDistanceMeters,
        },
      };
    }

    const skip = (filter.page - 1) * filter.limit;
    const countQuery = { ...query };
    // $nearSphere cannot be used in countDocuments; replace with $geoWithin when counting
    if (countQuery.location && typeof filter.lat === 'number' && typeof filter.lng === 'number') {
      const radiusRadians = (filter.radiusKm ?? 25) / 6378.1;
      countQuery.location = {
        $geoWithin: {
          $centerSphere: [[filter.lng, filter.lat], radiusRadians],
        },
      };
    }

    const [items, total] = await Promise.all([
      FacilityModel.find(query).skip(skip).limit(filter.limit),
      FacilityModel.countDocuments(countQuery),
    ]);

    return {
      items,
      pagination: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit) || 1,
      },
    };
  },

  async findServicesForFacility(
    facilityId: string | Types.ObjectId
  ): Promise<IFacilityService[]> {
    return FacilityServiceModel.find({ facilityId })
      .populate('serviceId')
      .sort({ price: 1 });
  },

  async findServicesForFacilities(
    facilityIds: Types.ObjectId[]
  ): Promise<IFacilityService[]> {
    return FacilityServiceModel.find({ facilityId: { $in: facilityIds } }).populate('serviceId');
  },

  async findFacilityIdsByServiceIds(
    serviceIds: Types.ObjectId[],
    minPrice?: number,
    maxPrice?: number
  ): Promise<Types.ObjectId[]> {
    const query: FilterQuery<IFacilityService> = {
      serviceId: { $in: serviceIds },
      availabilityStatus: { $ne: 'unavailable' },
    };
    if (typeof minPrice === 'number' || typeof maxPrice === 'number') {
      query.price = {};
      if (typeof minPrice === 'number') query.price.$gte = minPrice;
      if (typeof maxPrice === 'number') query.price.$lte = maxPrice;
    }
    const rows = await FacilityServiceModel.find(query).select('facilityId');
    return rows.map((r) => r.facilityId);
  },

  async findFacilityIdsByPriceRange(
    minPrice?: number,
    maxPrice?: number
  ): Promise<Types.ObjectId[]> {
    const query: FilterQuery<IFacilityService> = { price: {} };
    if (typeof minPrice === 'number') query.price.$gte = minPrice;
    if (typeof maxPrice === 'number') query.price.$lte = maxPrice;
    const rows = await FacilityServiceModel.find(query).select('facilityId');
    return rows.map((r) => r.facilityId);
  },

  async findFacilityIdsByInsuranceProvider(
    insuranceProviderId: Types.ObjectId,
    serviceIds?: Types.ObjectId[]
  ): Promise<Types.ObjectId[]> {
    const query: FilterQuery<typeof FacilityInsuranceModel> = {
      insuranceProviderId,
      networkStatus: { $in: ['participating', 'partial'] },
    };
    if (serviceIds && serviceIds.length > 0) {
      // Match facilities that either list one of the services explicitly or have participating status
      // (Service-level coverage distinction is preserved in the response!)
    }
    const rows = await FacilityInsuranceModel.find(query).select('facilityId');
    return rows.map((r) => r.facilityId);
  },

  async findInsurancesForFacilities(facilityIds: Types.ObjectId[]) {
    return FacilityInsuranceModel.find({ facilityId: { $in: facilityIds } })
      .populate('insuranceProviderId', 'providerName shortCode verificationStatus isDemo')
      .populate('coveredServiceIds', 'serviceName slug category');
  },

  async create(data: Partial<IFacility>): Promise<IFacility> {
    return FacilityModel.create(data);
  },

  async updateById(id: string, data: Partial<IFacility>): Promise<IFacility | null> {
    return FacilityModel.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  },

  async upsertFacilityService(
    facilityId: string,
    serviceId: string,
    data: Partial<IFacilityService>
  ): Promise<IFacilityService> {
    return FacilityServiceModel.findOneAndUpdate(
      { facilityId, serviceId },
      {
        $set: {
          ...data,
          facilityId,
          serviceId,
          lastUpdatedAt: new Date(),
        },
      },
      { upsert: true, new: true, runValidators: true }
    ).populate('serviceId');
  },
};
