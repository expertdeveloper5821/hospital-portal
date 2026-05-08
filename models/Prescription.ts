import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const PharmacyStatus = {
  PENDING:   "PENDING",
  PARTIAL:   "PARTIAL",
  FULFILLED: "FULFILLED",
} as const;

export type PharmacyStatusType = (typeof PharmacyStatus)[keyof typeof PharmacyStatus];

// ── Sub-document interfaces ───────────────────────────────────────────────────

export interface IMedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
  administeredAt?: Date[];
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IPrescription extends Document {
  appointmentId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  patientId: mongoose.Types.ObjectId;
  medicines: IMedicineItem[];
  specialInstructions?: string;
  diagnosis: string;
  icdCode?: string;
  pharmacyStatus: PharmacyStatusType;
  dispensedMedicines: string[];
  dispensingNote?: string;
  dispensedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const MedicineItemSchema = new Schema<IMedicineItem>(
  {
    name:           { type: String, required: true, trim: true },
    dosage:         { type: String, required: true, trim: true },
    frequency:      { type: String, required: true, trim: true },
    duration:       { type: String, required: true, trim: true },
    instructions:   { type: String, trim: true },
    administeredAt: { type: [Date], default: [] },
  },
  { _id: false }
);

const PrescriptionSchema = new Schema<IPrescription>(
  {
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment", required: true },
    doctorId:      { type: Schema.Types.ObjectId, ref: "User", required: true },
    patientId:     { type: Schema.Types.ObjectId, ref: "User", required: true },
    medicines:     { type: [MedicineItemSchema], default: [] },
    specialInstructions: { type: String, trim: true },
    diagnosis:     { type: String, required: true, trim: true },
    icdCode:       { type: String, trim: true },
    pharmacyStatus:     { type: String, enum: Object.values(PharmacyStatus), default: PharmacyStatus.PENDING },
    dispensedMedicines: { type: [String], default: [] },
    dispensingNote:     { type: String, trim: true },
    dispensedAt:        { type: Date },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

PrescriptionSchema.index({ appointmentId: 1 });
PrescriptionSchema.index({ doctorId: 1 });
PrescriptionSchema.index({ patientId: 1, createdAt: -1 });
PrescriptionSchema.index({ createdAt: -1 });
PrescriptionSchema.index({ pharmacyStatus: 1 });
PrescriptionSchema.index({ dispensedAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Prescription: Model<IPrescription> =
  mongoose.models.Prescription ??
  mongoose.model<IPrescription>("Prescription", PrescriptionSchema);

export default Prescription;
