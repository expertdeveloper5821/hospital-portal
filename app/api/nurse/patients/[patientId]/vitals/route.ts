import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import MedicalRecord from "@/models/MedicalRecord";
import User from "@/models/User";
import Patient from "@/models/Patient";
import Bed from "@/models/Bed";
import mongoose from "mongoose";
import { differenceInYears } from "date-fns";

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
  let pid: mongoose.Types.ObjectId;
  try { pid = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patient ID" }, { status: 400 });
  }

  const [records, user, patient, bed] = await Promise.all([
    MedicalRecord.find({ patientId: pid })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    User.findById(pid).select("name profilePhoto").lean(),
    Patient.findOne({ userId: pid }).select("dob bloodGroup").lean(),
    Bed.findOne({ patientId: pid, status: "OCCUPIED" }).select("bedNumber ward").lean(),
  ]);

  const age = patient?.dob
    ? differenceInYears(new Date(), new Date(patient.dob))
    : null;

  return NextResponse.json({
    patient: {
      name:        user?.name ?? "Unknown",
      age,
      bloodGroup:  patient?.bloodGroup ?? null,
      ward:        bed?.ward ?? null,
      bedNumber:   bed?.bedNumber ?? null,
    },
    records: records.map((r) => ({
      _id:       String(r._id),
      vitals:    r.vitals ?? null,
      notes:     r.notes ?? null,
      diagnosis: r.diagnosis ?? null,
      createdAt: r.createdAt,
    })),
  });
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
  let pid: mongoose.Types.ObjectId;
  try { pid = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patient ID" }, { status: 400 });
  }

  const body = await req.json();
  const { bp, temperature, pulse, spo2, weight, height, notes } = body;

  if (!bp && !temperature && !pulse && !spo2 && !weight) {
    return NextResponse.json({ error: "At least one vital sign is required" }, { status: 400 });
  }

  const record = await MedicalRecord.create({
    patientId: pid,
    doctorId:  new mongoose.Types.ObjectId(session.user.userId),
    vitals: {
      ...(bp          ? { bp }          : {}),
      ...(temperature ? { temperature } : {}),
      ...(pulse       ? { pulse }       : {}),
      ...(spo2        ? { spo2 }        : {}),
      ...(weight      ? { weight }      : {}),
      ...(height      ? { height }      : {}),
    },
    notes: notes?.trim() || "Vitals recorded by nurse",
  });

  await logAudit(session.user.userId, "VITALS_RECORDED", "MedicalRecord", String(record._id), {
    patientId, bp: body.bp, temperature: body.temperature, pulse: body.pulse, spo2: body.spo2,
  });

  return NextResponse.json(
    {
      _id:       String(record._id),
      vitals:    record.vitals,
      notes:     record.notes,
      createdAt: record.createdAt,
    },
    { status: 201 }
  );
}
