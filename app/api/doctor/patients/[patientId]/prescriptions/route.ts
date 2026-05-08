import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import Prescription from "@/models/Prescription";
import mongoose from "mongoose";

export async function GET(
  _req: NextRequest,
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

  const prescriptions = await Prescription.find({ doctorId, patientId: patientObjId })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json(
    prescriptions.map((p) => ({
      _id:                 String(p._id),
      diagnosis:           p.diagnosis,
      icdCode:             p.icdCode    ?? null,
      medicines:           p.medicines,
      specialInstructions: p.specialInstructions ?? "",
      createdAt:           p.createdAt,
    }))
  );
}
