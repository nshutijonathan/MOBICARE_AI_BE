import mongoose, { Document, Schema, Types } from 'mongoose';
import { UserRole } from '../types/common';

export interface IUser extends Document {
  fullName: string;
  email: string;
  passwordHash: string;
  phone?: string;
  role: UserRole;
  preferredLanguage: 'en' | 'rw' | 'fr';
  location?: {
    city?: string;
    district?: string;
    address?: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  savedFacilities: Types.ObjectId[];
  managedFacilityId?: Types.ObjectId;
  managedPharmacyId?: Types.ObjectId;
  privacyConsent: {
    medicalReportProcessing: boolean;
    saveVoiceTranscripts?: boolean;
    consentUpdatedAt?: Date;
  };
  isEmailVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['patient', 'facility_admin', 'pharmacy_admin', 'rider', 'admin'],
      default: 'patient',
      index: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'rw', 'fr'],
      default: 'en',
    },
    location: {
      city: { type: String, trim: true },
      district: { type: String, trim: true },
      address: { type: String, trim: true },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    savedFacilities: [{ type: Schema.Types.ObjectId, ref: 'Facility' }],
    managedFacilityId: { type: Schema.Types.ObjectId, ref: 'Facility' },
    managedPharmacyId: { type: Schema.Types.ObjectId, ref: 'Pharmacy' },
    privacyConsent: {
      medicalReportProcessing: { type: Boolean, default: false },
      saveVoiceTranscripts: { type: Boolean, default: false },
      consentUpdatedAt: { type: Date },
    },
    isEmailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<IUser>('User', userSchema);
