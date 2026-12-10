import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IRider extends Document {
  userId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  name: string;
  phone: string;
  active: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const riderSchema = new Schema<IRider>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    pharmacyId: { type: Schema.Types.ObjectId, ref: 'Pharmacy', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const RiderModel = mongoose.model<IRider>('Rider', riderSchema);

export interface IRiderLocation extends Document {
  riderId: Types.ObjectId;
  orderId: Types.ObjectId;
  lat: number;
  lng: number;
  updatedAt: Date;
}

const riderLocationSchema = new Schema<IRiderLocation>(
  {
    riderId: { type: Schema.Types.ObjectId, ref: 'Rider', required: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true, index: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

export const RiderLocationModel = mongoose.model<IRiderLocation>('RiderLocation', riderLocationSchema);
