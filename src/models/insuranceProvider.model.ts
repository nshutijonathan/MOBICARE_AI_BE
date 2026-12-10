import mongoose, { Document, Schema } from 'mongoose';
import { VerificationStatus } from '../types/common';

export interface IInsuranceProvider extends Document {
  providerName: string;
  shortCode: string;
  description?: string;
  schemes: string[];
  contactInformation: {
    phone?: string;
    email?: string;
    website?: string;
  };
  verificationStatus: VerificationStatus;
  lastVerifiedAt?: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const insuranceProviderSchema = new Schema<IInsuranceProvider>(
  {
    providerName: { type: String, required: true, trim: true, unique: true },
    shortCode: { type: String, required: true, trim: true, uppercase: true, index: true },
    description: { type: String, trim: true },
    schemes: [{ type: String, trim: true }],
    contactInformation: {
      phone: { type: String, trim: true },
      email: { type: String, trim: true },
      website: { type: String, trim: true },
    },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified', 'demo'],
      default: 'demo',
      index: true,
    },
    lastVerifiedAt: { type: Date },
    isDemo: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const InsuranceProviderModel = mongoose.model<IInsuranceProvider>(
  'InsuranceProvider',
  insuranceProviderSchema
);
