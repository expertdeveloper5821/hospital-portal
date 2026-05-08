import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import LabTest from "@/models/LabTest";
import User from "@/models/User";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid  = new mongoose.Types.ObjectId(session.user.userId);
  const labs = await LabTest.find({ patientId: pid }).sort({ createdAt: -1 }).lean();

  if (!labs.length) return NextResponse.json([]);

  const doctorIds = [...new Set(labs.map((l) => String(l.doctorId)))];
  const doctors   = await User.find({ _id: { $in: doctorIds } }).select("name").lean();
  const doctorMap = new Map(doctors.map((d) => [String(d._id), d.name]));

  return NextResponse.json(
    labs.map((l) => ({
      _id:          String(l._id),
      testName:     l.testName,
      status:       l.status,
      priority:     l.priority,
      resultFlag:   l.resultFlag ?? null,
      resultValues: l.resultValues ?? [],
      reportUrl:    l.reportUrl ?? null,
      notes:        l.notes ?? null,
      doctorName:   doctorMap.get(String(l.doctorId)) ?? "Unknown",
      createdAt:    l.createdAt,
    }))
  );
}
