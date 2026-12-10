import mongoose, { Document, Schema, Types } from 'mongoose';
import { IOperatingHours } from './facility.model';

export interface IPharmacy extends Document {
  facilityId: Types.ObjectId;
  deliveryAvailable: boolean;
  deliveryAreas: string[];
  deliveryFeeRwf?: number;
  acceptsElectronicPrescription: boolean;
  operatingHours: IOperatingHours[];
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pharmacySchema = new Schema<IPharmacy>(
  {
    facilityId: {
      type: Schema.Types.ObjectId,
      ref: 'Facility',
      required: true,
      unique: true,
      index: true,
    },
    deliveryAvailable: { type: Boolean, default: false },
    deliveryAreas: [{ type: String, trim: true }],
    deliveryFeeRwf: { type: Number, min: 0 },
    acceptsElectronicPrescription: { type: Boolean, default: true },
    operatingHours: [
      {
        day: {
          type: String,
          enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
          required: true,
        },
        open: { type: String, default: '08:00' },
        close: { type: String, default: '20:00' },
        isClosed: { type: Boolean, default: false },
      },
    ],
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PharmacyModel = mongoose.model<IPharmacy>('Pharmacy', pharmacySchema);
