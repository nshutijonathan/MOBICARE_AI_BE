import { FilterQuery } from 'mongoose';
import { AuditLogModel, IAuditLog } from '../models';

export const auditLogRepo = {
  async create(data: Partial<IAuditLog>): Promise<IAuditLog> {
    return AuditLogModel.create(data);
  },

  async list(filter: FilterQuery<IAuditLog> = {}, page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      AuditLogModel.find(filter)
        .populate('actorId', 'fullName email role')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit),
      AuditLogModel.countDocuments(filter),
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
