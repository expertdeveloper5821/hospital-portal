import mongoose, { Schema, Document, Model } from "mongoose";

// ── Sub-document ──────────────────────────────────────────────────────────────

export interface IPatientSummary {
  patientId: mongoose.Types.ObjectId;
  patientName: string;
  bedNumber: string;
  condition: string;
  medicationsGiven: string[];
  vitalsSummary: string;
  notes: string;
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IShiftHandover extends Document {
  nurseId: mongoose.Types.ObjectId;
  ward: string;
  shift: "MORNING" | "EVENING" | "NIGHT";
  date: Date;
  patientSummaries: IPatientSummary[];
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const PatientSummarySchema = new Schema<IPatientSummary>(
  {
    patientId:        { type: Schema.Types.ObjectId, ref: "User", required: true },
    patientName:      { type: String, required: true, trim: true },
    bedNumber:        { type: String, required: true, trim: true },
    condition:        { type: String, trim: true, default: "" },
    medicationsGiven: { type: [String], default: [] },
    vitalsSummary:    { type: String, trim: true, default: "" },
    notes:            { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const ShiftHandoverSchema = new Schema<IShiftHandover>(
  {
    nurseId:          { type: Schema.Types.ObjectId, ref: "User", required: true },
    ward:             { type: String, required: true, trim: true },
    shift:            { type: String, enum: ["MORNING", "EVENING", "NIGHT"], required: true },
    date:             { type: Date, required: true },
    patientSummaries: { type: [PatientSummarySchema], default: [] },
    notes:            { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

ShiftHandoverSchema.index({ nurseId: 1, createdAt: -1 });
ShiftHandoverSchema.index({ ward: 1, date: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const ShiftHandover: Model<IShiftHandover> =
  mongoose.models.ShiftHandover ??
  mongoose.model<IShiftHandover>("ShiftHandover", ShiftHandoverSchema);

export default ShiftHandover;
