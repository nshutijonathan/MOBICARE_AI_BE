import { FilterQuery, Types } from 'mongoose';
import { IMedicalReport, MedicalReportModel } from '../models';

export const medicalReportRepo = {
  async create(data: Partial<IMedicalReport>): Promise<IMedicalReport> {
    return MedicalReportModel.create(data);
  },

  async findById(id: string | Types.ObjectId): Promise<IMedicalReport | null> {
    return MedicalReportModel.findById(id);
  },

  async findByIdAndUser(
    id: string | Types.ObjectId,
    userId: string | Types.ObjectId
  ): Promise<IMedicalReport | null> {
    return MedicalReportModel.findOne({ _id: id, userId });
  },

  async listByUser(userId: string | Types.ObjectId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const filter: FilterQuery<IMedicalReport> = { userId };
    const [items, total] = await Promise.all([
      MedicalReportModel.find(filter)
        .select('-rawExtractedText')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      MedicalReportModel.countDocuments(filter),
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

  async updateById(
    id: string | Types.ObjectId,
    data: Partial<IMedicalReport>
  ): Promise<IMedicalReport | null> {
    return MedicalReportModel.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  },

  async deleteByIdAndUser(
    id: string,
    userId: string | Types.ObjectId
  ): Promise<IMedicalReport | null> {
    return MedicalReportModel.findOneAndDelete({ _id: id, userId });
  },

  async deleteAllForUser(userId: string | Types.ObjectId): Promise<IMedicalReport[]> {
    const reports = await MedicalReportModel.find({ userId });
    await MedicalReportModel.deleteMany({ userId });
    return reports;
  },
};
