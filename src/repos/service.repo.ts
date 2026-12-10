import { FilterQuery, Types } from 'mongoose';
import { IService, ServiceModel } from '../models';

export const serviceRepo = {
  async findById(id: string | Types.ObjectId): Promise<IService | null> {
    return ServiceModel.findById(id);
  },

  async findBySlug(slug: string): Promise<IService | null> {
    return ServiceModel.findOne({ slug: slug.toLowerCase().trim() });
  },

  async findMatching(queryText?: string, category?: string): Promise<IService[]> {
    const filter: FilterQuery<IService> = {};
    if (category) {
      filter.category = category;
    }
    if (queryText && queryText.trim()) {
      const regex = new RegExp(queryText.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { serviceName: regex },
        { slug: regex },
        { description: regex },
        { keywords: regex },
      ];
    }
    return ServiceModel.find(filter).sort({ category: 1, serviceName: 1 });
  },

  async create(data: Partial<IService>): Promise<IService> {
    return ServiceModel.create(data);
  },

  async updateById(id: string, data: Partial<IService>): Promise<IService | null> {
    return ServiceModel.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  },
};
