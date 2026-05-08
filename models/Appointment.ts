import mongoose, { Schema, Document, Model } from "mongoose";

// ── Enums ─────────────────────────────────────────────────────────────────────

export const AppointmentType = {
  SCHEDULED: "SCHEDULED",
  WALK_IN: "WALK_IN",
} as const;

export type AppointmentTypeValue = (typeof AppointmentType)[keyof typeof AppointmentType];

export const AppointmentStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  NO_SHOW: "NO_SHOW",
} as const;

export type AppointmentStatusValue = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IAppointment extends Document {
  patientId: mongoose.Types.ObjectId;
  doctorId: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  date: Date;
  timeSlot: string;
  type: AppointmentTypeValue;
  status: AppointmentStatusValue;
  reason?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const AppointmentSchema = new Schema<IAppointment>(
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
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: Object.values(AppointmentType),
      required: true,
      default: AppointmentType.SCHEDULED,
    },
    status: {
      type: String,
      enum: Object.values(AppointmentStatus),
      required: true,
      default: AppointmentStatus.PENDING,
    },
    reason: {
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

AppointmentSchema.index({ patientId: 1, date: -1 });
AppointmentSchema.index({ doctorId: 1, date: -1 });
AppointmentSchema.index({ departmentId: 1 });
AppointmentSchema.index({ status: 1 });
AppointmentSchema.index({ date: -1 });
AppointmentSchema.index({ createdAt: -1 });

// ── Model ─────────────────────────────────────────────────────────────────────

const Appointment: Model<IAppointment> =
  mongoose.models.Appointment ?? mongoose.model<IAppointment>("Appointment", AppointmentSchema);

export default Appointment;
