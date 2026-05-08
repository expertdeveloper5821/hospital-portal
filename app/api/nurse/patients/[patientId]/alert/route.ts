import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import Notification from "@/models/Notification";
import User from "@/models/User";
import Appointment from "@/models/Appointment";
import mongoose from "mongoose";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { patientId } = await params;
  let pid: mongoose.Types.ObjectId;
  try { pid = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patient ID" }, { status: 400 });
  }

  const { reason } = await req.json();
  if (!reason?.trim()) {
    return NextResponse.json({ error: "reason is required" }, { status: 400 });
  }

  // Find the patient's assigned doctor
  let doctorId: mongoose.Types.ObjectId | undefined;

  const rx = await Prescription.findOne({ patientId: pid })
    .sort({ createdAt: -1 })
    .select("doctorId")
    .lean();

  if (rx?.doctorId) {
    doctorId = rx.doctorId as mongoose.Types.ObjectId;
  } else {
    const appt = await Appointment.findOne({
      patientId: pid,
      status: { $in: ["CONFIRMED", "PENDING", "COMPLETED"] },
    })
      .sort({ createdAt: -1 })
      .select("doctorId")
      .lean();
    if (appt?.doctorId) doctorId = appt.doctorId as mongoose.Types.ObjectId;
  }

  if (!doctorId) {
    return NextResponse.json({ error: "No assigned doctor found for patient" }, { status: 404 });
  }

  const [patientUser] = await Promise.all([
    User.findById(pid).select("name").lean(),
  ]);

  await Notification.create({
    userId:  doctorId,
    type:    "CRITICAL_ALERT",
    message: `🚨 CRITICAL ALERT — Patient: ${patientUser?.name ?? "Unknown"}. Reason: ${reason.trim()}. Reported by Nurse ${session.user.name}.`,
    link:    `/doctor/patients/${patientId}`,
    isRead:  false,
  });

  return NextResponse.json({ success: true, doctorId: String(doctorId) });
}
