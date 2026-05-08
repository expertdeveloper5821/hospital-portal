import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import LabTest from "@/models/LabTest";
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

  const labs = await LabTest.find({ doctorId, patientId: patientObjId })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json(
    labs.map((l) => ({
      _id:          String(l._id),
      testName:     l.testName,
      priority:     l.priority,
      status:       l.status,
      resultFlag:   l.resultFlag   ?? null,
      resultValues: l.resultValues ?? [],
      reportUrl:    l.reportUrl    ?? null,
      notes:        l.notes        ?? "",
      createdAt:    l.createdAt,
    }))
  );
}
