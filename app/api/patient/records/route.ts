import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import MedicalRecord from "@/models/MedicalRecord";
import User from "@/models/User";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid = new mongoose.Types.ObjectId(session.user.userId);

  const records = await MedicalRecord.find({ patientId: pid })
    .sort({ createdAt: -1 })
    .lean();

  if (!records.length) return NextResponse.json([]);

  const doctorIds = [...new Set(records.map((r) => String(r.doctorId)))];
  const doctors   = await User.find({ _id: { $in: doctorIds } }).select("name profilePhoto").lean();
  const doctorMap = new Map(doctors.map((d) => [String(d._id), d]));

  return NextResponse.json(
    records.map((r) => {
      const doc = doctorMap.get(String(r.doctorId));
      return {
        _id:         String(r._id),
        vitals:      r.vitals ?? null,
        diagnosis:   r.diagnosis ?? null,
        notes:       r.notes ?? null,
        attachments: r.attachments ?? [],
        appointmentId: r.appointmentId ? String(r.appointmentId) : null,
        doctor:      { name: doc?.name ?? "Unknown", photo: doc?.profilePhoto ?? null },
        createdAt:   r.createdAt,
      };
    })
  );
}
