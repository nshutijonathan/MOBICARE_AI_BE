import { FilterQuery, Types } from 'mongoose';
import {
  FacilityInsuranceModel,
  IFacilityInsurance,
  IInsuranceProvider,
  InsuranceProviderModel,
  IUserInsurance,
  UserInsuranceModel,
} from '../models';

export const insuranceRepo = {
  async listProviders(filter: FilterQuery<IInsuranceProvider> = {}): Promise<IInsuranceProvider[]> {
    return InsuranceProviderModel.find(filter).sort({ providerName: 1 });
  },

  async findProviderById(id: string | Types.ObjectId): Promise<IInsuranceProvider | null> {
    return InsuranceProviderModel.findById(id);
  },

  async findProviderByNameOrCode(term: string): Promise<IInsuranceProvider | null> {
    const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    return InsuranceProviderModel.findOne({
      $or: [{ providerName: regex }, { shortCode: regex }, { schemes: regex }],
    });
  },

  async createProvider(data: Partial<IInsuranceProvider>): Promise<IInsuranceProvider> {
    return InsuranceProviderModel.create(data);
  },

  async updateProvider(
    id: string,
    data: Partial<IInsuranceProvider>
  ): Promise<IInsuranceProvider | null> {
    return InsuranceProviderModel.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  },

  // User insurance profiles
  async findUserInsurances(userId: string | Types.ObjectId): Promise<IUserInsurance[]> {
    return UserInsuranceModel.find({ userId })
      .populate('insuranceProviderId')
      .sort({ isPrimary: -1, createdAt: -1 });
  },

  async createUserInsurance(data: Partial<IUserInsurance>): Promise<IUserInsurance> {
    const doc = await UserInsuranceModel.create(data);
    return doc.populate('insuranceProviderId');
  },

  async clearPrimaryForUser(userId: string | Types.ObjectId): Promise<void> {
    await UserInsuranceModel.updateMany({ userId }, { $set: { isPrimary: false } });
  },

  async deleteUserInsurance(
    id: string,
    userId: string | Types.ObjectId
  ): Promise<IUserInsurance | null> {
    return UserInsuranceModel.findOneAndDelete({ _id: id, userId });
  },

  async deleteAllForUser(userId: string | Types.ObjectId): Promise<void> {
    await UserInsuranceModel.deleteMany({ userId });
  },

  // Facility insurance mappings
  async findFacilityInsurancesByFacility(
    facilityId: string | Types.ObjectId
  ): Promise<IFacilityInsurance[]> {
    return FacilityInsuranceModel.find({ facilityId })
      .populate('insuranceProviderId')
      .populate('coveredServiceIds', 'serviceName slug category');
  },

  async findFacilityInsurancesByProvider(
    insuranceProviderId: string | Types.ObjectId,
    schemeName?: string
  ): Promise<IFacilityInsurance[]> {
    const filter: FilterQuery<IFacilityInsurance> = { insuranceProviderId };
    if (schemeName && schemeName.trim()) {
      filter.schemeName = new RegExp(
        schemeName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
    }
    return FacilityInsuranceModel.find(filter)
      .populate('facilityId')
      .populate('insuranceProviderId')
      .populate('coveredServiceIds', 'serviceName slug category');
  },

  async upsertFacilityInsurance(
    facilityId: string,
    insuranceProviderId: string,
    schemeName: string,
    data: Partial<IFacilityInsurance>
  ): Promise<IFacilityInsurance> {
    return FacilityInsuranceModel.findOneAndUpdate(
      { facilityId, insuranceProviderId, schemeName },
      { $set: { ...data, facilityId, insuranceProviderId, schemeName } },
      { upsert: true, new: true, runValidators: true }
    );
  },
};
