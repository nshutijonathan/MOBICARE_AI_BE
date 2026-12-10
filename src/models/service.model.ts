import mongoose, { Document, Schema } from 'mongoose';
import { ServiceCategory } from '../types/common';

export interface IService extends Document {
  serviceName: string;
  slug: string;
  category: ServiceCategory;
  description?: string;
  keywords: string[];
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    serviceName: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
    category: {
      type: String,
      enum: [
        'consultation',
        'laboratory',
        'imaging',
        'maternity',
        'dental',
        'pharmacy',
        'specialist',
        'emergency',
        'preventive',
        'other',
      ],
      required: true,
      index: true,
    },
    description: { type: String, trim: true },
    keywords: [{ type: String, trim: true, lowercase: true }],
  },
  { timestamps: true }
);

serviceSchema.index({ serviceName: 'text', description: 'text', keywords: 'text' });

export const ServiceModel = mongoose.model<IService>('Service', serviceSchema);
