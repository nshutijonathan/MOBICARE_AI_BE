import mongoose, { Document, Schema, Types } from 'mongoose';
import { RequestStatus } from '../types/common';

export interface IAppointment extends Document {
  userId: Types.ObjectId;
  facilityId: Types.ObjectId;
  serviceId: Types.ObjectId;
  insuranceProviderId?: Types.ObjectId;
  preferredDate: string; // YYYY-MM-DD
  preferredTime: string; // HH:mm
  contactPhone: string;
  notes?: string;
  requestStatus: RequestStatus;
  facilityResponseNote?: string;
  proposedDate?: string;
  proposedTime?: string;
  createdAt: Date;
  updatedAt: Date;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    facilityId: {
      type: Schema.Types.ObjectId,
      ref: 'Facility',
      required: true,
      index: true,
    },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    insuranceProviderId: { type: Schema.Types.ObjectId, ref: 'InsuranceProvider' },
    preferredDate: { type: String, required: true, trim: true },
    preferredTime: { type: String, required: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    // Per Part 3.6: Always starts as pending until a participating facility confirms
    requestStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'declined', 'rescheduled', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    facilityResponseNote: { type: String, trim: true, maxlength: 1000 },
    proposedDate: { type: String, trim: true },
    proposedTime: { type: String, trim: true },
  },
  { timestamps: true }
);

appointmentSchema.index({ userId: 1, createdAt: -1 });
appointmentSchema.index({ facilityId: 1, requestStatus: 1, createdAt: -1 });

export const AppointmentModel = mongoose.model<IAppointment>('Appointment', appointmentSchema);
