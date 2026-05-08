import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import MedicalRecord from "@/models/MedicalRecord";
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
  const doctorId      = new mongoose.Types.ObjectId(session.user.userId);
  const patientObjId  = new mongoose.Types.ObjectId(patientId);

  const hasAccess = await Appointment.exists({ doctorId, patientId: patientObjId });
  if (!hasAccess) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { notes } = await req.json();
  if (!notes?.trim()) {
    return NextResponse.json({ error: "Note content is required" }, { status: 400 });
  }

  const record = await MedicalRecord.create({
    patientId: patientObjId,
    doctorId,
    notes: notes.trim(),
  });

  return NextResponse.json({ _id: String(record._id), notes: record.notes, createdAt: record.createdAt });
}
