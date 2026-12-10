import { Types } from 'mongoose';
import { appointmentRepo, facilityRepo, serviceRepo } from '../repos';
import { AuthUserPayload, RequestStatus } from '../types/common';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

export const appointmentService = {
  async createRequest(
    userId: string,
    input: {
      facilityId: string;
      serviceId: string;
      insuranceProviderId?: string;
      preferredDate: string;
      preferredTime: string;
      contactPhone: string;
      notes?: string;
    }
  ) {
    const [facility, service] = await Promise.all([
      facilityRepo.findById(input.facilityId),
      serviceRepo.findById(input.serviceId),
    ]);

    if (!facility) throw new NotFoundError('Healthcare facility not found');
    if (!service) throw new NotFoundError('Healthcare service not found');

    // Part 3.6: Always labelled pending until facility confirms
    const appointment = await appointmentRepo.create({
      userId: new Types.ObjectId(userId),
      facilityId: new Types.ObjectId(input.facilityId),
      serviceId: new Types.ObjectId(input.serviceId),
      insuranceProviderId: input.insuranceProviderId
        ? new Types.ObjectId(input.insuranceProviderId)
        : undefined,
      preferredDate: input.preferredDate,
      preferredTime: input.preferredTime,
      contactPhone: input.contactPhone,
      notes: input.notes,
      requestStatus: 'pending',
    });

    await auditService.log({
      actorId: userId,
      actorRole: 'patient',
      action: 'APPOINTMENT_REQUEST_CREATED',
      resourceType: 'Appointment',
      resourceId: appointment._id.toString(),
      metadata: { facilityId: input.facilityId, serviceId: input.serviceId },
    });

    return {
      appointment,
      statusNotice:
        'Your appointment request has been recorded with status "pending". It is not a confirmed booking until the participating facility responds.',
    };
  },

  async listRequests(actor: AuthUserPayload, page = 1, limit = 20, status?: string) {
    const filter: Record<string, unknown> = {};
    if (status) filter.requestStatus = status;

    if (actor.role === 'patient') {
      filter.userId = new Types.ObjectId(actor.userId);
    } else if (actor.role === 'facility_admin') {
      if (!actor.managedFacilityId) {
        throw new ForbiddenError('No facility assigned to this administrator account');
      }
      filter.facilityId = new Types.ObjectId(actor.managedFacilityId);
    }

    return appointmentRepo.list(filter, page, limit);
  },

  async getById(appointmentId: string, actor: AuthUserPayload) {
    const appt = await appointmentRepo.findById(appointmentId);
    if (!appt) {
      throw new NotFoundError('Appointment request not found');
    }

    const ownerId = (appt.userId as any)?._id?.toString() ?? appt.userId.toString();
    const facId = (appt.facilityId as any)?._id?.toString() ?? appt.facilityId.toString();

    if (actor.role === 'patient' && ownerId !== actor.userId) {
      throw new ForbiddenError('You can only view your own appointment requests');
    }
    if (actor.role === 'facility_admin' && actor.managedFacilityId !== facId) {
      throw new ForbiddenError('You can only view appointment requests for your facility');
    }

    return appt;
  },

  async updateStatus(
    appointmentId: string,
    input: {
      requestStatus: RequestStatus;
      facilityResponseNote?: string;
      proposedDate?: string;
      proposedTime?: string;
    },
    actor: AuthUserPayload
  ) {
    const existing = await appointmentRepo.findById(appointmentId);
    if (!existing) {
      throw new NotFoundError('Appointment request not found');
    }

    const ownerId = (existing.userId as any)?._id?.toString() ?? existing.userId.toString();
    const facId = (existing.facilityId as any)?._id?.toString() ?? existing.facilityId.toString();

    if (actor.role === 'patient') {
      if (ownerId !== actor.userId) {
        throw new ForbiddenError('You can only cancel your own appointment requests');
      }
      if (input.requestStatus !== 'cancelled') {
        throw new ForbiddenError('Patients can only cancel their appointment requests');
      }
    } else if (actor.role === 'facility_admin') {
      if (actor.managedFacilityId !== facId) {
        throw new ForbiddenError('You can only manage requests for your assigned facility');
      }
    } else if (actor.role !== 'admin') {
      throw new ForbiddenError();
    }

    const updated = await appointmentRepo.updateById(appointmentId, {
      requestStatus: input.requestStatus,
      facilityResponseNote: input.facilityResponseNote,
      proposedDate: input.proposedDate,
      proposedTime: input.proposedTime,
    });

    await auditService.log({
      actorId: actor.userId,
      actorRole: actor.role,
      action: 'APPOINTMENT_STATUS_UPDATED',
      resourceType: 'Appointment',
      resourceId: appointmentId,
      metadata: { requestStatus: input.requestStatus },
    });

    return updated;
  },
};
