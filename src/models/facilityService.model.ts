import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IFacilityService extends Document {
  facilityId: Types.ObjectId;
  serviceId: Types.ObjectId;
  availabilityStatus: 'available' | 'limited' | 'unavailable' | 'by_appointment';
  price?: number;
  priceMax?: number;
  currency: string;
  priceNotes?: string;
  lastUpdatedAt: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const facilityServiceSchema = new Schema<IFacilityService>(
  {
    facilityId: {
      type: Schema.Types.ObjectId,
      ref: 'Facility',
      required: true,
      index: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'limited', 'unavailable', 'by_appointment'],
      default: 'available',
    },
    price: { type: Number, min: 0 },
    priceMax: { type: Number, min: 0 },
    currency: { type: String, default: 'RWF', uppercase: true, trim: true },
    priceNotes: { type: String, trim: true },
    lastUpdatedAt: { type: Date, default: Date.now },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

facilityServiceSchema.index({ facilityId: 1, serviceId: 1 }, { unique: true });

export const FacilityServiceModel = mongoose.model<IFacilityService>(
  'FacilityService',
  facilityServiceSchema
);
