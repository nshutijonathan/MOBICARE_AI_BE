import mongoose, { Document, Schema, Types } from 'mongoose';
import { VerificationStatus } from '../types/common';

export interface IUserInsurance extends Document {
  userId: Types.ObjectId;
  insuranceProviderId: Types.ObjectId;
  schemeName: string;
  memberReference?: string;
  isPrimary: boolean;
  verificationStatus: VerificationStatus;
  createdAt: Date;
  updatedAt: Date;
}

const userInsuranceSchema = new Schema<IUserInsurance>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    insuranceProviderId: {
      type: Schema.Types.ObjectId,
      ref: 'InsuranceProvider',
      required: true,
    },
    schemeName: { type: String, required: true, trim: true },
    // Optional sensitive reference — never required unless user explicitly supplies it
    memberReference: { type: String, trim: true },
    isPrimary: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified', 'demo'],
      default: 'unverified',
    },
  },
  { timestamps: true }
);

userInsuranceSchema.index({ userId: 1, insuranceProviderId: 1, schemeName: 1 }, { unique: true });

export const UserInsuranceModel = mongoose.model<IUserInsurance>(
  'UserInsurance',
  userInsuranceSchema
);
