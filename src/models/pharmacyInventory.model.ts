import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IPharmacyInventory extends Document {
  pharmacyId: Types.ObjectId;
  medicineId: Types.ObjectId;
  price: number;
  currency: string;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'call_to_confirm';
  quantity?: number;
  packDetails?: string;
  lastUpdatedAt: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pharmacyInventorySchema = new Schema<IPharmacyInventory>(
  {
    pharmacyId: {
      type: Schema.Types.ObjectId,
      ref: 'Pharmacy',
      required: true,
      index: true,
    },
    medicineId: {
      type: Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
      index: true,
    },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'RWF', uppercase: true },
    stockStatus: {
      type: String,
      enum: ['in_stock', 'low_stock', 'out_of_stock', 'call_to_confirm'],
      default: 'in_stock',
      index: true,
    },
    quantity: { type: Number, min: 0 },
    packDetails: { type: String, trim: true },
    lastUpdatedAt: { type: Date, default: Date.now },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

pharmacyInventorySchema.index({ pharmacyId: 1, medicineId: 1 }, { unique: true });

export const PharmacyInventoryModel = mongoose.model<IPharmacyInventory>(
  'PharmacyInventory',
  pharmacyInventorySchema
);
