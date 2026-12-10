import { FilterQuery, Types } from 'mongoose';
import {
  IPharmacy,
  IPharmacyInventory,
  PharmacyInventoryModel,
  PharmacyModel,
} from '../models';

export const pharmacyRepo = {
  async findById(id: string | Types.ObjectId): Promise<IPharmacy | null> {
    return PharmacyModel.findById(id).populate('facilityId');
  },

  async findByFacilityId(facilityId: string | Types.ObjectId): Promise<IPharmacy | null> {
    return PharmacyModel.findOne({ facilityId }).populate('facilityId');
  },

  async list(filter: FilterQuery<IPharmacy> = {}): Promise<IPharmacy[]> {
    return PharmacyModel.find(filter).populate('facilityId').sort({ createdAt: -1 });
  },

  async create(data: Partial<IPharmacy>): Promise<IPharmacy> {
    return PharmacyModel.create(data);
  },

  async updateById(id: string, data: Partial<IPharmacy>): Promise<IPharmacy | null> {
    return PharmacyModel.findByIdAndUpdate(id, data, { new: true, runValidators: true }).populate(
      'facilityId'
    );
  },

  async findInventoryByPharmacy(
    pharmacyId: string | Types.ObjectId
  ): Promise<IPharmacyInventory[]> {
    return PharmacyInventoryModel.find({ pharmacyId })
      .populate('medicineId')
      .sort({ price: 1 });
  },

  async findInventoryByMedicineIds(
    medicineIds: Types.ObjectId[],
    inStockOnly = false
  ): Promise<IPharmacyInventory[]> {
    const query: FilterQuery<IPharmacyInventory> = {
      medicineId: { $in: medicineIds },
    };
    if (inStockOnly) {
      query.stockStatus = { $in: ['in_stock', 'low_stock'] };
    }
    return PharmacyInventoryModel.find(query)
      .populate('medicineId')
      .populate({
        path: 'pharmacyId',
        populate: { path: 'facilityId' },
      })
      .sort({ price: 1 });
  },

  async findInventoryItem(
    pharmacyId: string | Types.ObjectId,
    medicineId: string | Types.ObjectId
  ): Promise<IPharmacyInventory | null> {
    return PharmacyInventoryModel.findOne({ pharmacyId, medicineId }).populate('medicineId');
  },

  async upsertInventory(
    pharmacyId: string,
    medicineId: string,
    data: Partial<IPharmacyInventory>
  ): Promise<IPharmacyInventory> {
    return PharmacyInventoryModel.findOneAndUpdate(
      { pharmacyId, medicineId },
      {
        $set: {
          ...data,
          pharmacyId,
          medicineId,
          lastUpdatedAt: new Date(),
        },
      },
      { upsert: true, new: true, runValidators: true }
    ).populate('medicineId');
  },
};
