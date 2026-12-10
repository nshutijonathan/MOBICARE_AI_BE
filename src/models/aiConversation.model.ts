import mongoose, { Document, Schema, Types } from 'mongoose';

export type NavigatorIntent =
  | 'find_facility'
  | 'check_insurance'
  | 'find_medicine'
  | 'understand_report'
  | 'book_appointment'
  | 'general_info'
  | 'treatment_advice'
  | 'urgent_symptoms';

export interface INavigatorContext {
  lastIntent?: NavigatorIntent;
  serviceQuery?: string;
  facilityType?: string;
  location?: string;
  insuranceProvider?: string;
  medicineQuery?: string;
  pendingSlots?: string[];
}

export interface IAIConversation extends Document {
  userId?: Types.ObjectId;
  sessionToken?: string;
  title: string;
  conversationContext: INavigatorContext;
  createdAt: Date;
  updatedAt: Date;
}

const aiConversationSchema = new Schema<IAIConversation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    sessionToken: { type: String, trim: true, index: true },
    title: { type: String, default: 'Healthcare Navigation', trim: true, maxlength: 160 },
    conversationContext: {
      lastIntent: {
        type: String,
        enum: [
          'find_facility',
          'check_insurance',
          'find_medicine',
          'understand_report',
          'book_appointment',
          'general_info',
          'urgent_symptoms',
        ],
      },
      serviceQuery: { type: String },
      facilityType: { type: String },
      location: { type: String },
      insuranceProvider: { type: String },
      medicineQuery: { type: String },
      pendingSlots: [{ type: String }],
    },
  },
  { timestamps: true }
);

aiConversationSchema.index({ userId: 1, updatedAt: -1 });

export const AIConversationModel = mongoose.model<IAIConversation>(
  'AIConversation',
  aiConversationSchema
);
