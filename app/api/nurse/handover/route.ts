import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import ShiftHandover from "@/models/ShiftHandover";
import mongoose from "mongoose";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { ward, shift, patientSummaries, notes } = await req.json();

  if (!ward?.trim()) {
    return NextResponse.json({ error: "ward is required" }, { status: 400 });
  }
  if (!shift || !["MORNING", "EVENING", "NIGHT"].includes(shift)) {
    return NextResponse.json({ error: "shift must be MORNING, EVENING, or NIGHT" }, { status: 400 });
  }

  const handover = await ShiftHandover.create({
    nurseId: new mongoose.Types.ObjectId(session.user.userId),
    ward:    ward.trim(),
    shift,
    date:    new Date(),
    patientSummaries: (patientSummaries ?? []).map((s: {
      patientId: string; patientName: string; bedNumber: string;
      condition: string; medicationsGiven: string[]; vitalsSummary: string; notes: string;
    }) => ({
      patientId:        new mongoose.Types.ObjectId(s.patientId),
      patientName:      s.patientName ?? "",
      bedNumber:        s.bedNumber ?? "",
      condition:        s.condition ?? "",
      medicationsGiven: s.medicationsGiven ?? [],
      vitalsSummary:    s.vitalsSummary ?? "",
      notes:            s.notes ?? "",
    })),
    notes: notes?.trim() ?? "",
  });

  return NextResponse.json({ _id: String(handover._id) }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const ward = req.nextUrl.searchParams.get("ward");
  const filter: Record<string, unknown> = {
    nurseId: new mongoose.Types.ObjectId(session.user.userId),
  };
  if (ward) filter.ward = ward;

  const records = await ShiftHandover.find(filter)
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return NextResponse.json(
    records.map((h) => ({
      _id:      String(h._id),
      ward:     h.ward,
      shift:    h.shift,
      date:     h.date,
      patientCount: h.patientSummaries.length,
      notes:    h.notes,
      createdAt: h.createdAt,
    }))
  );
}
