import mongoose, { Schema, Document, Model } from "mongoose";

// ── Sub-document interfaces ───────────────────────────────────────────────────

export interface IAvailabilitySlot {
  day: string;
  slots: string[];
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IDoctor extends Document {
  userId: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  specialization: string;
  licenseNo: string;
  consultationFee: number;
  bio?: string;
  availability: IAvailabilitySlot[];
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const AvailabilitySlotSchema = new Schema<IAvailabilitySlot>(
  {
    day: {
      type: String,
      required: true,
      enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    },
    slots: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const DoctorSchema = new Schema<IDoctor>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
    },
    licenseNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    bio: {
      type: String,
      trim: true,
    },
    availability: {
      type: [AvailabilitySlotSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

DoctorSchema.index({ userId: 1 });
DoctorSchema.index({ departmentId: 1 });
DoctorSchema.index({ specialization: 1 });
DoctorSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Doctor: Model<IDoctor> =
  mongoose.models.Doctor ?? mongoose.model<IDoctor>("Doctor", DoctorSchema);

export default Doctor;
