import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import LabTest from "@/models/LabTest";
import Notification from "@/models/Notification";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const userId   = new mongoose.Types.ObjectId(session.user.userId);
  const now      = new Date();
  const todayStart  = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd    = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const monthStart  = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd    = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [todayTotal, completedToday, pendingLab, monthPatientIds, unreadNotifs] = await Promise.all([
    Appointment.countDocuments({ doctorId: userId, date: { $gte: todayStart, $lt: todayEnd } }),
    Appointment.countDocuments({ doctorId: userId, date: { $gte: todayStart, $lt: todayEnd }, status: "COMPLETED" }),
    LabTest.countDocuments({ doctorId: userId, status: { $in: ["PENDING", "PROCESSING"] } }),
    Appointment.distinct("patientId", { doctorId: userId, date: { $gte: monthStart, $lt: monthEnd } }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return NextResponse.json({
    todayTotal,
    completedToday,
    pendingLab,
    monthPatients: monthPatientIds.length,
    unreadNotifs,
  });
}
