import mongoose, { Document, Schema, Types } from 'mongoose';
import { MedicineRequestStatus } from '../types/common';

export interface IMedicineRequest extends Document {
  userId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  medicineId: Types.ObjectId;
  quantity: number;
  fulfillmentMethod: 'collection' | 'delivery';
  deliveryAddress?: string;
  contactPhone: string;
  prescriptionFileRef?: string;
  prescriptionVerified: boolean;
  notes?: string;
  requestStatus: MedicineRequestStatus;
  pharmacyResponseNote?: string;
  estimatedTotalRwf?: number;
  createdAt: Date;
  updatedAt: Date;
}

const medicineRequestSchema = new Schema<IMedicineRequest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    pharmacyId: {
      type: Schema.Types.ObjectId,
      ref: 'Pharmacy',
      required: true,
      index: true,
    },
    medicineId: { type: Schema.Types.ObjectId, ref: 'Medicine', required: true },
    quantity: { type: Number, required: true, min: 1, max: 50, default: 1 },
    fulfillmentMethod: {
      type: String,
      enum: ['collection', 'delivery'],
      required: true,
    },
    deliveryAddress: { type: String, trim: true, maxlength: 500 },
    contactPhone: { type: String, required: true, trim: true },
    prescriptionFileRef: { type: String, trim: true },
    prescriptionVerified: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 1000 },
    requestStatus: {
      type: String,
      enum: [
        'pending',
        'prescription_review',
        'confirmed',
        'ready_for_collection',
        'out_for_delivery',
        'completed',
        'declined',
        'cancelled',
      ],
      default: 'pending',
      index: true,
    },
    pharmacyResponseNote: { type: String, trim: true, maxlength: 1000 },
    estimatedTotalRwf: { type: Number, min: 0 },
  },
  { timestamps: true }
);

medicineRequestSchema.index({ userId: 1, createdAt: -1 });
medicineRequestSchema.index({ pharmacyId: 1, requestStatus: 1, createdAt: -1 });

export const MedicineRequestModel = mongoose.model<IMedicineRequest>(
  'MedicineRequest',
  medicineRequestSchema
);
