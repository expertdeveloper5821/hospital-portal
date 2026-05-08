import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const Shift = {
  MORNING: "MORNING",
  EVENING: "EVENING",
  NIGHT:   "NIGHT",
} as const;

export type ShiftType = (typeof Shift)[keyof typeof Shift];

export const UserRole = {
  SUPER_ADMIN: "SUPER_ADMIN",
  DOCTOR: "DOCTOR",
  RECEPTIONIST: "RECEPTIONIST",
  LAB_ASSISTANT: "LAB_ASSISTANT",
  CHEMIST: "CHEMIST",
  NURSE: "NURSE",
  PATIENT: "PATIENT",
} as const;

export type UserRoleType = (typeof UserRole)[keyof typeof UserRole];

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: UserRoleType;
  isActive: boolean;
  profilePhoto?: string;
  phone?: string;
  shift?: ShiftType;
  section?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: true,
      default: UserRole.PATIENT,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    profilePhoto: { type: String },
    phone:        { type: String, trim: true },
    shift:        { type: String, enum: Object.values(Shift) },
    section:      { type: String, trim: true },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

UserSchema.index({ email: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ isActive: 1 });
UserSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const User: Model<IUser> =
  mongoose.models.User ?? mongoose.model<IUser>("User", UserSchema);

export default User;
