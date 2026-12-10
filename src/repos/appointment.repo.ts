import { FilterQuery, Types } from 'mongoose';
import { AppointmentModel, IAppointment } from '../models';

export const appointmentRepo = {
  async create(data: Partial<IAppointment>): Promise<IAppointment> {
    const doc = await AppointmentModel.create(data);
    return doc.populate([
      { path: 'facilityId', select: 'facilityName facilityType address city phone verificationStatus isDemo' },
      { path: 'serviceId', select: 'serviceName slug category' },
      { path: 'insuranceProviderId', select: 'providerName shortCode' },
    ]);
  },

  async findById(id: string | Types.ObjectId): Promise<IAppointment | null> {
    return AppointmentModel.findById(id)
      .populate('facilityId', 'facilityName facilityType address city phone verificationStatus isDemo')
      .populate('serviceId', 'serviceName slug category')
      .populate('insuranceProviderId', 'providerName shortCode')
      .populate('userId', 'fullName email phone');
  },

  async list(filter: FilterQuery<IAppointment> = {}, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      AppointmentModel.find(filter)
        .populate('facilityId', 'facilityName facilityType address city phone verificationStatus isDemo')
        .populate('serviceId', 'serviceName slug category')
        .populate('insuranceProviderId', 'providerName shortCode')
        .populate('userId', 'fullName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      AppointmentModel.countDocuments(filter),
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
    id: string,
    data: Partial<IAppointment>
  ): Promise<IAppointment | null> {
    return AppointmentModel.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    })
      .populate('facilityId', 'facilityName facilityType address city phone verificationStatus isDemo')
      .populate('serviceId', 'serviceName slug category')
      .populate('insuranceProviderId', 'providerName shortCode');
  },
};
