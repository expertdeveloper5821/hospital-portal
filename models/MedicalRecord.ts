import mongoose, { Schema, Document, Model } from "mongoose";

// ── Sub-document interfaces ───────────────────────────────────────────────────

export interface IVitals {
  bp?: string;
  temperature?: number;
  pulse?: number;
  spo2?: number;
  weight?: number;
  height?: number;
}

export interface IAttachment {
  name: string;
  url: string;
  type: string;
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IMedicalRecord extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  appointmentId?: mongoose.Types.ObjectId;
  vitals?: IVitals;
  diagnosis?: string;
  notes?: string;
  attachments: IAttachment[];
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const VitalsSchema = new Schema<IVitals>(
  {
    bp: { type: String, trim: true },
    temperature: { type: Number },
    pulse: { type: Number },
    spo2: { type: Number },
    weight: { type: Number },
    height: { type: Number },
  },
  { _id: false }
);

const AttachmentSchema = new Schema<IAttachment>(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const MedicalRecordSchema = new Schema<IMedicalRecord>(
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
    vitals: {
      type: VitalsSchema,
    },
    diagnosis: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    attachments: {
      type: [AttachmentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

MedicalRecordSchema.index({ patientId: 1, createdAt: -1 });
MedicalRecordSchema.index({ doctorId: 1 });
MedicalRecordSchema.index({ appointmentId: 1 });
MedicalRecordSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const MedicalRecord: Model<IMedicalRecord> =
  mongoose.models.MedicalRecord ??
  mongoose.model<IMedicalRecord>("MedicalRecord", MedicalRecordSchema);

export default MedicalRecord;
