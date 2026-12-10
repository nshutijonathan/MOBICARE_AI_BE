import mongoose, { Document, Schema } from 'mongoose';

export interface IMedicine extends Document {
  medicineName: string;
  activeIngredient: string;
  strength?: string;
  dosageForm: string;
  packSize?: string;
  manufacturer?: string;
  prescriptionRequired: boolean;
  pickupOnly: boolean;
  category?: string;
  description?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const medicineSchema = new Schema<IMedicine>(
  {
    medicineName: { type: String, required: true, trim: true, index: true },
    activeIngredient: { type: String, required: true, trim: true, index: true },
    strength: { type: String, trim: true },
    dosageForm: { type: String, required: true, trim: true },
    packSize: { type: String, trim: true },
    manufacturer: { type: String, trim: true },
    prescriptionRequired: { type: Boolean, default: false, index: true },
    pickupOnly: { type: Boolean, default: false },
    category: { type: String, trim: true, index: true },
    description: { type: String, trim: true },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

medicineSchema.index({ medicineName: 'text', activeIngredient: 'text', description: 'text' });

export const MedicineModel = mongoose.model<IMedicine>('Medicine', medicineSchema);
