import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import MedicalRecord from "@/models/MedicalRecord";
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

  const records = await MedicalRecord.find({
    patientId:       patientObjId,
    doctorId,
    "attachments.0": { $exists: true },
  }).select("attachments createdAt").lean();

  const documents = records
    .flatMap((r) =>
      r.attachments.map((a) => ({
        recordId:  String(r._id),
        name:      a.name,
        url:       a.url,
        type:      a.type,
        createdAt: r.createdAt,
      }))
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json(documents);
}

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

  const { name, url, type } = await req.json();
  if (!name || !url || !type) {
    return NextResponse.json({ error: "name, url and type are required" }, { status: 400 });
  }

  const record = await MedicalRecord.create({
    patientId: patientObjId,
    doctorId,
    attachments: [{ name, url, type }],
  });

  return NextResponse.json({
    recordId:  String(record._id),
    name,
    url,
    type,
    createdAt: record.createdAt,
  });
}
