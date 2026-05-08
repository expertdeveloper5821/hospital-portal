import mongoose, { Schema, Document, Model } from "mongoose";

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IMedicine extends Document {
  name: string;
  genericName?: string;
  category: string;
  manufacturer?: string;
  stock: number;
  unit: string;
  pricePerUnit: number;
  expiryDate: Date;
  lowStockThreshold: number;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const MedicineSchema = new Schema<IMedicine>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    genericName: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    manufacturer: {
      type: String,
      trim: true,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    pricePerUnit: {
      type: Number,
      required: true,
      min: 0,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
      default: 10,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

MedicineSchema.index({ name: 1 });
MedicineSchema.index({ genericName: 1 });
MedicineSchema.index({ category: 1 });
MedicineSchema.index({ expiryDate: 1 });
MedicineSchema.index({ stock: 1 });
MedicineSchema.index({ createdAt: -1 });

// Text search on name and genericName
MedicineSchema.index({ name: "text", genericName: "text" });

// ── Model ─────────────────────────────────────────────────────────────────────

const Medicine: Model<IMedicine> =
  mongoose.models.Medicine ?? mongoose.model<IMedicine>("Medicine", MedicineSchema);

export default Medicine;
