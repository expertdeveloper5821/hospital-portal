import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const Ward = {
  GENERAL: "GENERAL",
  ICU: "ICU",
  EMERGENCY: "EMERGENCY",
  MATERNITY: "MATERNITY",
  PEDIATRIC: "PEDIATRIC",
} as const;

export type WardType = (typeof Ward)[keyof typeof Ward];

export const BedStatus = {
  AVAILABLE: "AVAILABLE",
  OCCUPIED: "OCCUPIED",
  MAINTENANCE: "MAINTENANCE",
} as const;

export type BedStatusType = (typeof BedStatus)[keyof typeof BedStatus];

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IBed extends Document {
  ward: WardType;
  bedNumber: string;
  status: BedStatusType;
  patientId: mongoose.Types.ObjectId | null;
  admittedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const BedSchema = new Schema<IBed>(
  {
    ward: {
      type: String,
      enum: Object.values(Ward),
      required: true,
    },
    bedNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(BedStatus),
      required: true,
      default: BedStatus.AVAILABLE,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    admittedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

BedSchema.index({ ward: 1, status: 1 });
BedSchema.index({ patientId: 1 });
BedSchema.index({ status: 1 });
BedSchema.index({ bedNumber: 1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Bed: Model<IBed> =
  mongoose.models.Bed ?? mongoose.model<IBed>("Bed", BedSchema);

export default Bed;
