import mongoose, { Document, Schema } from 'mongoose';
import { FacilityType, VerificationStatus } from '../types/common';

export interface IOperatingHours {
  day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  open: string;
  close: string;
  isClosed?: boolean;
}

export interface IFacility extends Document {
  facilityName: string;
  facilityType: FacilityType;
  description?: string;
  address: string;
  city: string;
  district?: string;
  country: string;
  location?: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  phone?: string;
  email?: string;
  website?: string;
  operatingHours: IOperatingHours[];
  is24Hours: boolean;
  verificationStatus: VerificationStatus;
  lastVerifiedAt?: Date;
  dataSourceNote?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const operatingHoursSchema = new Schema<IOperatingHours>(
  {
    day: {
      type: String,
      enum: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      required: true,
    },
    open: { type: String, default: '08:00' },
    close: { type: String, default: '17:00' },
    isClosed: { type: Boolean, default: false },
  },
  { _id: false }
);

const facilitySchema = new Schema<IFacility>(
  {
    facilityName: { type: String, required: true, trim: true, index: true },
    facilityType: {
      type: String,
      enum: [
        'hospital',
        'clinic',
        'laboratory',
        'pharmacy',
        'specialist_center',
        'maternity',
        'other',
      ],
      required: true,
      index: true,
    },
    description: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, default: 'Kigali', index: true },
    district: { type: String, trim: true, index: true },
    country: { type: String, default: 'Rwanda', trim: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
    phone: { type: String, trim: true },
    email: { type: String, trim: true },
    website: { type: String, trim: true },
    operatingHours: { type: [operatingHoursSchema], default: [] },
    is24Hours: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['verified', 'pending', 'unverified', 'demo'],
      default: 'demo',
      index: true,
    },
    lastVerifiedAt: { type: Date },
    dataSourceNote: {
      type: String,
      default: 'Fictional demonstration listing — not a live institutional feed.',
    },
    isDemo: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

facilitySchema.index({ location: '2dsphere' });
facilitySchema.index({ facilityName: 'text', description: 'text', address: 'text', district: 'text' });

export const FacilityModel = mongoose.model<IFacility>('Facility', facilitySchema);
