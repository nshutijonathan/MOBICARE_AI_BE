import mongoose, { Document, Schema, Types } from 'mongoose';

export type InterpretationStatus =
  | 'within_supplied_range'
  | 'below_supplied_range'
  | 'above_supplied_range'
  | 'range_not_supplied'
  | 'unclear';

export interface IReportResult {
  testName: string;
  extractedValue: string;
  numericValue?: number;
  unit?: string;
  referenceRangeText?: string;
  referenceMin?: number;
  referenceMax?: number;
  extractionConfidence: 'high' | 'medium' | 'low';
  interpretationStatus: InterpretationStatus;
  plainLanguageNote?: string;
}

export interface IMedicalReport extends Document {
  userId: Types.ObjectId;
  originalFileName: string;
  mimeType: string;
  fileReference?: string; // Private path relative to UPLOAD_DIR (never served publicly)
  reportType: string;
  laboratoryName?: string;
  reportDate?: string;
  processingStatus: 'processing' | 'completed' | 'needs_review' | 'failed';
  consentGranted: boolean;
  rawExtractedText?: string;
  results: IReportResult[];
  plainLanguageSummary?: string;
  uncertaintyNotices: string[];
  questionsForDoctor: string[];
  safetyDisclaimer: string;
  isDemoSample: boolean;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reportResultSchema = new Schema<IReportResult>(
  {
    testName: { type: String, required: true, trim: true },
    extractedValue: { type: String, required: true, trim: true },
    numericValue: { type: Number },
    unit: { type: String, trim: true },
    referenceRangeText: { type: String, trim: true },
    referenceMin: { type: Number },
    referenceMax: { type: Number },
    extractionConfidence: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    interpretationStatus: {
      type: String,
      enum: [
        'within_supplied_range',
        'below_supplied_range',
        'above_supplied_range',
        'range_not_supplied',
        'unclear',
      ],
      default: 'unclear',
    },
    plainLanguageNote: { type: String, trim: true },
  },
  { _id: true }
);

const medicalReportSchema = new Schema<IMedicalReport>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalFileName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    fileReference: { type: String, trim: true },
    reportType: { type: String, default: 'Laboratory Report', trim: true },
    laboratoryName: { type: String, trim: true },
    reportDate: { type: String, trim: true },
    processingStatus: {
      type: String,
      enum: ['processing', 'completed', 'needs_review', 'failed'],
      default: 'processing',
      index: true,
    },
    consentGranted: { type: Boolean, required: true },
    rawExtractedText: { type: String },
    results: { type: [reportResultSchema], default: [] },
    plainLanguageSummary: { type: String },
    uncertaintyNotices: { type: [String], default: [] },
    questionsForDoctor: { type: [String], default: [] },
    safetyDisclaimer: {
      type: String,
      default:
        'This summary is for educational information only and is not a medical diagnosis, prescription, or treatment recommendation. Always discuss laboratory results with a qualified healthcare professional who knows your clinical history.',
    },
    isDemoSample: { type: Boolean, default: false },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

medicalReportSchema.index({ userId: 1, createdAt: -1 });

export const MedicalReportModel = mongoose.model<IMedicalReport>(
  'MedicalReport',
  medicalReportSchema
);
