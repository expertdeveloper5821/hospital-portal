import mongoose, { Schema, Document, Model } from "mongoose";

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IDepartment extends Document {
  name: string;
  description?: string;
  headDoctorId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const DepartmentSchema = new Schema<IDepartment>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    headDoctorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

DepartmentSchema.index({ name: 1 });
DepartmentSchema.index({ headDoctorId: 1 });
DepartmentSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Department: Model<IDepartment> =
  mongoose.models.Department ?? mongoose.model<IDepartment>("Department", DepartmentSchema);

export default Department;
