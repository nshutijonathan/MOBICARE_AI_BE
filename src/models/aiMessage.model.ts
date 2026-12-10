import mongoose, { Document, Schema, Types } from 'mongoose';
import { NavigatorIntent } from './aiConversation.model';

export interface IAIMessage extends Document {
  conversationId: Types.ObjectId;
  sender: 'user' | 'assistant' | 'system';
  message: string;
  intent?: NavigatorIntent;
  structuredResults?: Record<string, unknown>;
  suggestedActions?: Array<{
    type: string;
    label: string;
    payload?: Record<string, unknown>;
  }>;
  createdAt: Date;
}

const aiMessageSchema = new Schema<IAIMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'AIConversation',
      required: true,
      index: true,
    },
    sender: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    message: { type: String, required: true },
    intent: {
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
    structuredResults: { type: Schema.Types.Mixed },
    suggestedActions: [
      {
        type: { type: String, required: true },
        label: { type: String, required: true },
        payload: { type: Schema.Types.Mixed },
      },
    ],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

aiMessageSchema.index({ conversationId: 1, createdAt: 1 });

export const AIMessageModel = mongoose.model<IAIMessage>('AIMessage', aiMessageSchema);
