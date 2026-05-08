import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const Gender = {
  MALE: "MALE",
  FEMALE: "FEMALE",
  OTHER: "OTHER",
} as const;

export type GenderType = (typeof Gender)[keyof typeof Gender];

export const BloodGroup = {
  A_POS: "A+",
  A_NEG: "A-",
  B_POS: "B+",
  B_NEG: "B-",
  AB_POS: "AB+",
  AB_NEG: "AB-",
  O_POS: "O+",
  O_NEG: "O-",
} as const;

export type BloodGroupType = (typeof BloodGroup)[keyof typeof BloodGroup];

// ── Sub-document interfaces ───────────────────────────────────────────────────

export interface IAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IEmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IPatient extends Document {
  userId: mongoose.Types.ObjectId;
  dob: Date;
  gender: GenderType;
  bloodGroup: BloodGroupType;
  address: IAddress;
  emergencyContact: IEmergencyContact;
  allergies: string[];
  chronicConditions: string[];
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const AddressSchema = new Schema<IAddress>(
  {
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const EmergencyContactSchema = new Schema<IEmergencyContact>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    relation: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const PatientSchema = new Schema<IPatient>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    dob: {
      type: Date,
      required: true,
    },
    gender: {
      type: String,
      enum: Object.values(Gender),
      required: true,
    },
    bloodGroup: {
      type: String,
      enum: Object.values(BloodGroup),
      required: true,
    },
    address: {
      type: AddressSchema,
      required: true,
    },
    emergencyContact: {
      type: EmergencyContactSchema,
      required: true,
    },
    allergies: {
      type: [String],
      default: [],
    },
    chronicConditions: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

PatientSchema.index({ userId: 1 });
PatientSchema.index({ bloodGroup: 1 });
PatientSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Patient: Model<IPatient> =
  mongoose.models.Patient ?? mongoose.model<IPatient>("Patient", PatientSchema);

export default Patient;
