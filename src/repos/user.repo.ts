import { FilterQuery, Types, UpdateQuery } from 'mongoose';
import { IUser, UserModel } from '../models';

export const userRepo = {
  async findById(id: string | Types.ObjectId): Promise<IUser | null> {
    return UserModel.findById(id).populate('savedFacilities', 'facilityName facilityType city district address verificationStatus isDemo');
  },

  async findByEmail(email: string, includePassword = false): Promise<IUser | null> {
    const query = UserModel.findOne({ email: email.toLowerCase().trim() });
    if (includePassword) {
      query.select('+passwordHash');
    }
    return query;
  },

  async create(data: Partial<IUser>): Promise<IUser> {
    return UserModel.create(data);
  },

  async updateById(
    id: string | Types.ObjectId,
    update: UpdateQuery<IUser>
  ): Promise<IUser | null> {
    return UserModel.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  },

  async deleteById(id: string | Types.ObjectId): Promise<IUser | null> {
    return UserModel.findByIdAndDelete(id);
  },

  async list(filter: FilterQuery<IUser> = {}, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      UserModel.countDocuments(filter),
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
};
