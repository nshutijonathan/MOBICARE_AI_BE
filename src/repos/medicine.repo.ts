import { FilterQuery, Types } from 'mongoose';
import {
  IMedicine,
  IMedicineRequest,
  MedicineModel,
  MedicineRequestModel,
} from '../models';

export const medicineRepo = {
  async findById(id: string | Types.ObjectId): Promise<IMedicine | null> {
    return MedicineModel.findById(id);
  },

  async search(queryText?: string, prescriptionRequired?: boolean): Promise<IMedicine[]> {
    const filter: FilterQuery<IMedicine> = {};
    if (typeof prescriptionRequired === 'boolean') {
      filter.prescriptionRequired = prescriptionRequired;
    }
    if (queryText && queryText.trim()) {
      const escaped = queryText.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { medicineName: regex },
        { activeIngredient: regex },
        { description: regex },
        { category: regex },
      ];
    }
    return MedicineModel.find(filter).sort({ medicineName: 1 });
  },

  async create(data: Partial<IMedicine>): Promise<IMedicine> {
    return MedicineModel.create(data);
  },

  // Medicine requests
  async createRequest(data: Partial<IMedicineRequest>): Promise<IMedicineRequest> {
    const created = await MedicineRequestModel.create(data);
    return created.populate([
      { path: 'medicineId' },
      { path: 'pharmacyId', populate: { path: 'facilityId', select: 'facilityName address city phone' } },
    ]);
  },

  async findRequestById(id: string | Types.ObjectId): Promise<IMedicineRequest | null> {
    return MedicineRequestModel.findById(id)
      .populate('medicineId')
      .populate({
        path: 'pharmacyId',
        populate: { path: 'facilityId', select: 'facilityName address city phone' },
      })
      .populate('userId', 'fullName email phone');
  },

  async listRequests(filter: FilterQuery<IMedicineRequest> = {}, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      MedicineRequestModel.find(filter)
        .populate('medicineId')
        .populate({
          path: 'pharmacyId',
          populate: { path: 'facilityId', select: 'facilityName address city phone' },
        })
        .populate('userId', 'fullName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      MedicineRequestModel.countDocuments(filter),
    ]);
    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  },

  async updateRequestById(
    id: string,
    data: Partial<IMedicineRequest>
  ): Promise<IMedicineRequest | null> {
    return MedicineRequestModel.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    })
      .populate('medicineId')
      .populate({
        path: 'pharmacyId',
        populate: { path: 'facilityId', select: 'facilityName address city phone' },
      });
  },
};
