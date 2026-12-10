import mongoose, { Document, Schema, Types } from 'mongoose';
import { VerificationStatus } from '../types/common';

export interface IFacilityInsurance extends Document {
  facilityId: Types.ObjectId;
  insuranceProviderId: Types.ObjectId;
  schemeName: string;
  networkStatus: 'participating' | 'partial' | 'unconfirmed';
  coveredServiceIds: Types.ObjectId[];
  coverageNotes?: string;
  estimatedCopayPercent?: number;
  priorAuthorisationRequired: boolean;
  authorisationInformation?: string;
  verificationStatus: VerificationStatus;
  lastVerifiedAt?: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const facilityInsuranceSchema = new Schema<IFacilityInsurance>(
  {
    facilityId: {
      type: Schema.Types.ObjectId,
      ref: 'Facility',
      required: true,
      index: true,
    },
    insuranceProviderId: {
      type: Schema.Types.ObjectId,
      ref: 'InsuranceProvider',
      required: true,
      index: true,
    },
    schemeName: { type: String, required: true, trim: true },
    networkStatus: {
      type: String,
      enum: ['participating', 'partial', 'unconfirmed'],
      default: 'participating',
    },
    coveredServiceIds: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    coverageNotes: { type: String, trim: true },
    estimatedCopayPercent: { type: Number, min: 0, max: 100 },
    priorAuthorisationRequired: { type: Boolean, default: false },
    authorisationInformation: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified', 'demo'],
      default: 'demo',
      index: true,
    },
    lastVerifiedAt: { type: Date },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

facilityInsuranceSchema.index(
  { facilityId: 1, insuranceProviderId: 1, schemeName: 1 },
  { unique: true }
);

export const FacilityInsuranceModel = mongoose.model<IFacilityInsurance>(
  'FacilityInsurance',
  facilityInsuranceSchema
);
