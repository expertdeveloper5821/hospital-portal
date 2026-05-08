import mongoose, { Schema, Document, Model } from "mongoose";

// ── Interface ─────────────────────────────────────────────────────────────────

export interface IAuditLog extends Document {
  userId: mongoose.Types.ObjectId;
  action: string;
  entity: string;
  entityId?: mongoose.Types.ObjectId | string;
  details?: Record<string, unknown>;
  ip?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────

const AuditLogSchema = new Schema<IAuditLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    entity: {
      type: String,
      required: true,
      trim: true,
    },
    entityId: {
      type: Schema.Types.Mixed,
    },
    details: {
      type: Schema.Types.Mixed,
    },
    ip: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────

AuditLogSchema.index({ userId: 1, createdAt: -1 });
AuditLogSchema.index({ entity: 1, entityId: 1 });
AuditLogSchema.index({ action: 1 });
AuditLogSchema.index({ createdAt: -1 });

// AuditLog records are high-volume and time-series in nature; TTL index
// automatically purges entries older than 1 year (31 536 000 seconds).
AuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 31_536_000 });

// ── Model ─────────────────────────────────────────────────────────────────────

const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog ?? mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);

export default AuditLog;
