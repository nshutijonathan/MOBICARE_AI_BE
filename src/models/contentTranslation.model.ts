import mongoose, { Document, Schema } from 'mongoose';

export type ContentEntity = 'service' | 'medicine_category' | 'facility_type';

export interface IContentTranslation extends Document {
  entity: ContentEntity;
  key: string;
  lang: 'fr' | 'rw';
  name: string;
  description?: string;
}

const contentTranslationSchema = new Schema<IContentTranslation>(
  {
    entity: { type: String, enum: ['service', 'medicine_category', 'facility_type'], required: true },
    key: { type: String, required: true, trim: true },
    lang: { type: String, enum: ['fr', 'rw'], required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

contentTranslationSchema.index({ entity: 1, key: 1, lang: 1 }, { unique: true });

export const ContentTranslationModel = mongoose.model<IContentTranslation>('ContentTranslation', contentTranslationSchema);
