import mongoose, { Schema, Document, Model } from "mongoose";

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IFeedback extends Document {
  patientId:     mongoose.Types.ObjectId;
  doctorId:      mongoose.Types.ObjectId;
  appointmentId: mongoose.Types.ObjectId;
  rating:        number;
  comment?:      string;
  createdAt:     Date;
  updatedAt:     Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const FeedbackSchema = new Schema<IFeedback>(
  {
    patientId:     { type: Schema.Types.ObjectId, ref: "User",        required: true },
    doctorId:      { type: Schema.Types.ObjectId, ref: "User",        required: true },
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment", required: true },
    rating:        { type: Number, required: true, min: 1, max: 5 },
    comment:       { type: String, trim: true },
  },
  { timestamps: true }
);

FeedbackSchema.index({ patientId: 1, createdAt: -1 });
FeedbackSchema.index({ doctorId: 1 });
FeedbackSchema.index({ appointmentId: 1 }, { unique: true });

// ── Model ─────────────────────────────────────────────────────────────────────

const Feedback: Model<IFeedback> =
  mongoose.models.Feedback ?? mongoose.model<IFeedback>("Feedback", FeedbackSchema);

export default Feedback;
