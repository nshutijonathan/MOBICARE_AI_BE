import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IDeliveryZone extends Document {
  pharmacyId: Types.ObjectId;
  maxDistanceKm: number;
  fee: number;
  currency: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const deliveryZoneSchema = new Schema<IDeliveryZone>(
  {
    pharmacyId: { type: Schema.Types.ObjectId, ref: 'Pharmacy', required: true, index: true },
    maxDistanceKm: { type: Number, required: true, min: 0.1 },
    fee: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'RWF' },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const DeliveryZoneModel = mongoose.model<IDeliveryZone>('DeliveryZone', deliveryZoneSchema);
