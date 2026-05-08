import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const BillStatus = {
  PENDING: "PENDING",
  PAID: "PAID",
  PARTIALLY_PAID: "PARTIALLY_PAID",
} as const;

export type BillStatusType = (typeof BillStatus)[keyof typeof BillStatus];

export const PaymentMode = {
  CASH: "CASH",
  CARD: "CARD",
  UPI: "UPI",
} as const;

export type PaymentModeType = (typeof PaymentMode)[keyof typeof PaymentMode];

// ── Sub-document interfaces ───────────────────────────────────────────────────

export interface ILineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IBill extends Document {
  patientId: mongoose.Types.ObjectId;
  appointmentId?: mongoose.Types.ObjectId;
  lineItems: ILineItem[];
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  status: BillStatusType;
  paymentMode?: PaymentModeType;
  paymentRef?: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const LineItemSchema = new Schema<ILineItem>(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const BillSchema = new Schema<IBill>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
    },
    lineItems: {
      type: [LineItemSchema],
      required: true,
      validate: {
        validator: (v: ILineItem[]) => v.length > 0,
        message: "Bill must have at least one line item",
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    tax: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(BillStatus),
      required: true,
      default: BillStatus.PENDING,
    },
    paymentMode: {
      type: String,
      enum: Object.values(PaymentMode),
    },
    paymentRef: {
      type: String,
      trim: true,
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

BillSchema.index({ patientId: 1, createdAt: -1 });
BillSchema.index({ appointmentId: 1 });
BillSchema.index({ status: 1 });
BillSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Bill: Model<IBill> =
  mongoose.models.Bill ?? mongoose.model<IBill>("Bill", BillSchema);

export default Bill;
