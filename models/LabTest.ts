import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const LabTestPriority = {
  NORMAL: "NORMAL",
  URGENT: "URGENT",
} as const;

export type LabTestPriorityType = (typeof LabTestPriority)[keyof typeof LabTestPriority];

export const LabTestStatus = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
} as const;

export type LabTestStatusType = (typeof LabTestStatus)[keyof typeof LabTestStatus];

export const ResultFlag = {
  NORMAL: "NORMAL",
  ABNORMAL: "ABNORMAL",
  CRITICAL: "CRITICAL",
} as const;

export type ResultFlagType = (typeof ResultFlag)[keyof typeof ResultFlag];

// ── Sub-document interfaces ───────────────────────────────────────────────────

export interface IResultValue {
  parameter: string;
  value: string;
  unit?: string;
  referenceRange?: string;
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface ILabTest extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  appointmentId?: mongoose.Types.ObjectId;
  testName: string;
  priority: LabTestPriorityType;
  status: LabTestStatusType;
  resultValues: IResultValue[];
  resultFlag?: ResultFlagType;
  reportUrl?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const ResultValueSchema = new Schema<IResultValue>(
  {
    parameter: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    unit: { type: String, trim: true },
    referenceRange: { type: String, trim: true },
  },
  { _id: false }
);

const LabTestSchema = new Schema<ILabTest>(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
    },
    testName: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      enum: Object.values(LabTestPriority),
      required: true,
      default: LabTestPriority.NORMAL,
    },
    status: {
      type: String,
      enum: Object.values(LabTestStatus),
      required: true,
      default: LabTestStatus.PENDING,
    },
    resultValues: {
      type: [ResultValueSchema],
      default: [],
    },
    resultFlag: {
      type: String,
      enum: Object.values(ResultFlag),
    },
    reportUrl: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

LabTestSchema.index({ patientId: 1, createdAt: -1 });
LabTestSchema.index({ doctorId: 1 });
LabTestSchema.index({ appointmentId: 1 });
LabTestSchema.index({ status: 1 });
LabTestSchema.index({ priority: 1 });
LabTestSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const LabTest: Model<ILabTest> =
  mongoose.models.LabTest ?? mongoose.model<ILabTest>("LabTest", LabTestSchema);

export default LabTest;
