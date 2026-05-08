import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Feedback from "@/models/Feedback";
import Appointment from "@/models/Appointment";
import mongoose from "mongoose";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid  = new mongoose.Types.ObjectId(session.user.userId);
  const body = await req.json();
  const { doctorId, appointmentId, rating, comment } = body;

  if (!doctorId || !appointmentId || !rating) {
    return NextResponse.json({ error: "doctorId, appointmentId and rating are required" }, { status: 400 });
  }

  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) {
    return NextResponse.json({ error: "rating must be an integer between 1 and 5" }, { status: 400 });
  }

  let doctorObjId: mongoose.Types.ObjectId;
  let apptObjId:   mongoose.Types.ObjectId;
  try {
    doctorObjId = new mongoose.Types.ObjectId(doctorId);
    apptObjId   = new mongoose.Types.ObjectId(appointmentId);
  } catch {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  // Verify this appointment belongs to this patient
  const appt = await Appointment.findById(apptObjId).select("patientId status").lean();
  if (!appt) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  if (String(appt.patientId) !== String(pid)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (appt.status !== "COMPLETED") {
    return NextResponse.json({ error: "Feedback can only be submitted for completed appointments" }, { status: 400 });
  }

  // Upsert feedback (one per appointment)
  const feedback = await Feedback.findOneAndUpdate(
    { appointmentId: apptObjId },
    {
      $set: {
        patientId: pid,
        doctorId:  doctorObjId,
        rating:    r,
        comment:   comment?.trim() ?? undefined,
      },
    },
    { upsert: true, new: true }
  );

  return NextResponse.json({ _id: String(feedback._id) }, { status: 201 });
}
