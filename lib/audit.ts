import { connectDB } from "@/lib/db";
import AuditLog from "@/models/AuditLog";
import mongoose from "mongoose";

export async function logAudit(
  userId: string,
  action: string,
  entity: string,
  entityId?: string,
  details?: Record<string, unknown>,
  ip?: string
): Promise<void> {
  try {
    await connectDB();
    await AuditLog.create({
      userId:   new mongoose.Types.ObjectId(userId),
      action,
      entity,
      entityId: entityId || undefined,
      details:  details  || undefined,
      ip:       ip       || undefined,
    });
  } catch {
    // Never propagate audit failures
  }
}
