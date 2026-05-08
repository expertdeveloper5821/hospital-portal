import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import LabTest from "@/models/LabTest";
import User from "@/models/User";
import Patient from "@/models/Patient";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { searchParams } = req.nextUrl;
  const statusParam   = searchParams.get("status");
  const priorityParam = searchParams.get("priority");

  const filter: Record<string, unknown> = {};
  if (statusParam && ["PENDING","PROCESSING","COMPLETED"].includes(statusParam)) {
    filter.status = statusParam;
  }
  if (priorityParam && ["NORMAL","URGENT"].includes(priorityParam)) {
    filter.priority = priorityParam;
  }

  const tests = await LabTest.find(filter)
    .sort({ priority: -1, createdAt: 1 }) // URGENT sorts after NORMAL alphabetically; handle client-side
    .lean();

  if (!tests.length) return NextResponse.json([]);

  const patientIds = tests.map((t) => t.patientId);
  const doctorIds  = tests.map((t) => t.doctorId);
  const allIds     = [...new Set([...patientIds, ...doctorIds].map(String))].map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: allIds } }).select("name email").lean(),
    Patient.find({ userId: { $in: patientIds } }).select("userId dob bloodGroup").lean(),
  ]);

  const userMap    = new Map(users.map((u) => [String(u._id), u]));
  const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

  const result = tests.map((t) => {
    const patUser  = userMap.get(String(t.patientId));
    const docUser  = userMap.get(String(t.doctorId));
    const profile  = profileMap.get(String(t.patientId));
    const dob      = profile?.dob;
    const age      = dob
      ? Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 3600 * 1000))
      : null;

    return {
      _id:          String(t._id),
      testName:     t.testName,
      priority:     t.priority,
      status:       t.status,
      resultFlag:   t.resultFlag   ?? null,
      resultValues: t.resultValues ?? [],
      reportUrl:    t.reportUrl    ?? null,
      notes:        t.notes        ?? "",
      createdAt:    t.createdAt,
      patient: {
        _id:        String(t.patientId),
        name:       patUser?.name  ?? "Unknown",
        age,
        bloodGroup: profile?.bloodGroup ?? null,
      },
      doctor: {
        _id:  String(t.doctorId),
        name: docUser?.name ?? "Unknown",
      },
    };
  });

  // Stable sort: URGENT first, then createdAt asc
  result.sort((a, b) => {
    if (a.priority === b.priority) return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return a.priority === "URGENT" ? -1 : 1;
  });

  return NextResponse.json(result);
}
