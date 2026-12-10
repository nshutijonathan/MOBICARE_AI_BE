import mongoose, { Document, Schema, Types } from 'mongoose';

export const ORDER_STATUSES = [
  'requested',
  'verifying_prescription',
  'quoted',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'picked_up',
  'declined',
  'cancelled',
  'failed_delivery',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type SubstitutionStatus = 'none' | 'proposed' | 'accepted' | 'declined';

export interface IOrderItem extends Document {
  orderId: Types.ObjectId;
  medicineId: Types.ObjectId;
  quantity: number;
  unitPrice: number;
  substitutionOfMedicineId?: Types.ObjectId;
  substitutionMedicineId?: Types.ObjectId;
  substitutionStatus: SubstitutionStatus;
  substitutionReason?: string;
  substitutionUnitPrice?: number;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    medicineId: { type: Schema.Types.ObjectId, ref: 'Medicine', required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    unitPrice: { type: Number, required: true, min: 0 },
    substitutionOfMedicineId: { type: Schema.Types.ObjectId, ref: 'Medicine' },
    substitutionMedicineId: { type: Schema.Types.ObjectId, ref: 'Medicine' },
    substitutionStatus: {
      type: String,
      enum: ['none', 'proposed', 'accepted', 'declined'],
      default: 'none',
    },
    substitutionReason: { type: String, trim: true, maxlength: 500 },
    substitutionUnitPrice: { type: Number, min: 0 },
  },
  { timestamps: true }
);

export const OrderItemModel = mongoose.model<IOrderItem>('OrderItem', orderItemSchema);

export interface IOrder extends Document {
  userId: Types.ObjectId;
  pharmacyId: Types.ObjectId;
  fulfillmentMethod: 'pickup' | 'delivery';
  status: OrderStatus;
  deliveryAddress?: string;
  deliveryNotes?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  contactPhone: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  paymentMethod: 'pay_on_delivery';
  prescriptionFilePath?: string;
  prescriptionStatus: 'not_required' | 'pending' | 'approved' | 'rejected';
  handoverCodeHash: string;
  riderId?: Types.ObjectId;
  eta?: string;
  declineReason?: string;
  rating?: number;
  ratingComment?: string;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    pharmacyId: { type: Schema.Types.ObjectId, ref: 'Pharmacy', required: true, index: true },
    fulfillmentMethod: { type: String, enum: ['pickup', 'delivery'], required: true },
    status: { type: String, enum: ORDER_STATUSES, required: true, index: true },
    deliveryAddress: { type: String, trim: true, maxlength: 500 },
    deliveryNotes: { type: String, trim: true, maxlength: 500 },
    deliveryLat: { type: Number },
    deliveryLng: { type: Number },
    contactPhone: { type: String, required: true, trim: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'RWF' },
    paymentMethod: { type: String, enum: ['pay_on_delivery'], default: 'pay_on_delivery' },
    prescriptionFilePath: { type: String, trim: true },
    prescriptionStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'rejected'],
      default: 'not_required',
    },
    handoverCodeHash: { type: String, required: true, select: false },
    riderId: { type: Schema.Types.ObjectId, ref: 'Rider' },
    eta: { type: String, trim: true },
    declineReason: { type: String, trim: true, maxlength: 500 },
    rating: { type: Number, min: 1, max: 5 },
    ratingComment: { type: String, trim: true, maxlength: 500 },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ pharmacyId: 1, status: 1, createdAt: -1 });

export const OrderModel = mongoose.model<IOrder>('Order', orderSchema);

export interface IOrderEvent extends Document {
  orderId: Types.ObjectId;
  fromStatus?: OrderStatus;
  toStatus: OrderStatus;
  actorId?: Types.ObjectId;
  actorRole: string;
  note?: string;
  createdAt: Date;
}

const orderEventSchema = new Schema<IOrderEvent>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    fromStatus: { type: String, enum: ORDER_STATUSES },
    toStatus: { type: String, enum: ORDER_STATUSES, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String, required: true },
    note: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const OrderEventModel = mongoose.model<IOrderEvent>('OrderEvent', orderEventSchema);
