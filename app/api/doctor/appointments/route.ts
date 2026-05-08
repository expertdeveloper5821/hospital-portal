import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
import mongoose from "mongoose";

// Supports ?date=YYYY-MM-DD  (single day)
// or       ?from=YYYY-MM-DD&to=YYYY-MM-DD  (inclusive range)
// Optional ?status=  filter

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const userId = new mongoose.Types.ObjectId(session.user.userId);
  const { searchParams } = req.nextUrl;

  const dateParam   = searchParams.get("date");
  const fromParam   = searchParams.get("from");
  const toParam     = searchParams.get("to");
  const statusParam = searchParams.get("status");

  let rangeStart: Date;
  let rangeEnd: Date;

  if (fromParam && toParam) {
    const from = new Date(fromParam);
    const to   = new Date(toParam);
    rangeStart = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    rangeEnd   = new Date(to.getFullYear(),   to.getMonth(),   to.getDate() + 1);
  } else {
    const base = dateParam ? new Date(dateParam) : new Date();
    rangeStart = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    rangeEnd   = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
  }

  const filter: Record<string, unknown> = {
    doctorId: userId,
    date: { $gte: rangeStart, $lt: rangeEnd },
  };
  if (statusParam) filter.status = statusParam;

  const raw = await Appointment.find(filter).sort({ date: 1, timeSlot: 1 }).lean();

  const patientIds = [...new Set(raw.map((a) => String(a.patientId)))];
  const patients   = await User.find({ _id: { $in: patientIds } })
    .select("name email profilePhoto")
    .lean();
  const byId = Object.fromEntries(patients.map((p) => [String(p._id), p]));

  const appointments = raw.map((a) => {
    const p = byId[String(a.patientId)];
    return {
      _id:          String(a._id),
      date:         a.date,
      timeSlot:     a.timeSlot,
      status:       a.status,
      type:         a.type,
      reason:       a.reason ?? "",
      notes:        a.notes  ?? "",
      departmentId: String(a.departmentId),
      patient:      p
        ? { _id: String(p._id), name: p.name, email: p.email, profilePhoto: (p as any).profilePhoto ?? null }
        : null,
    };
  });

  return NextResponse.json({ appointments });
}
