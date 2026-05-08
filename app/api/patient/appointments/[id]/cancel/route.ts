import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import mongoose from "mongoose";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let apptId: mongoose.Types.ObjectId;
  try { apptId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid appointment ID" }, { status: 400 });
  }

  const pid  = new mongoose.Types.ObjectId(session.user.userId);
  const appt = await Appointment.findById(apptId);

  if (!appt) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  if (String(appt.patientId) !== String(pid)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (appt.status === "CANCELLED") {
    return NextResponse.json({ error: "Appointment is already cancelled" }, { status: 400 });
  }

  if (["COMPLETED", "NO_SHOW"].includes(appt.status)) {
    return NextResponse.json({ error: "Cannot cancel a completed appointment" }, { status: 400 });
  }

  // Enforce 2-hour cancellation window
  const [startHour, startMin] = appt.timeSlot.split("-")[0].split(":").map(Number);
  const slotDatetime = new Date(appt.date);
  slotDatetime.setHours(startHour, startMin, 0, 0);

  const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
  if (slotDatetime <= twoHoursFromNow) {
    return NextResponse.json(
      { error: "Appointments cannot be cancelled within 2 hours of the slot time" },
      { status: 422 }
    );
  }

  appt.status = "CANCELLED";
  await appt.save();

  return NextResponse.json({ _id: String(appt._id), status: appt.status });
}
