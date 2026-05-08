import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Patient from "@/models/Patient";
import Doctor from "@/models/Doctor";
import Appointment from "@/models/Appointment";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    totalPatients,
    totalDoctors,
    todayAppointments,
    pendingAppointments,
    completedToday,
    recentPatients,
    upcomingAppointments,
  ] = await Promise.all([
    Patient.countDocuments({ status: "active" }),
    Doctor.countDocuments({ status: "available" }),
    Appointment.countDocuments({ date: { $gte: today, $lt: tomorrow } }),
    Appointment.countDocuments({ status: { $in: ["scheduled", "confirmed"] } }),
    Appointment.countDocuments({ date: { $gte: today, $lt: tomorrow }, status: "completed" }),
    Patient.find().sort({ createdAt: -1 }).limit(5).lean(),
    Appointment.find({ date: { $gte: today }, status: { $in: ["scheduled", "confirmed"] } })
      .populate("patient", "name patientId")
      .populate({ path: "doctor", populate: { path: "user", select: "name" } })
      .sort({ date: 1 })
      .limit(5)
      .lean(),
  ]);

  return NextResponse.json({
    totalPatients,
    totalDoctors,
    todayAppointments,
    pendingAppointments,
    completedToday,
    recentPatients,
    upcomingAppointments,
  });
}
