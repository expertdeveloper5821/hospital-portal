import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";
import Appointment from "@/models/Appointment";
import mongoose from "mongoose";

const WEEKDAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { searchParams } = req.nextUrl;
  const doctorId = searchParams.get("doctorId");
  const dateStr  = searchParams.get("date");

  if (!doctorId || !dateStr) {
    return NextResponse.json({ error: "doctorId and date are required" }, { status: 400 });
  }

  let doctorObjId: mongoose.Types.ObjectId;
  try { doctorObjId = new mongoose.Types.ObjectId(doctorId); } catch {
    return NextResponse.json({ error: "Invalid doctorId" }, { status: 400 });
  }

  const date     = new Date(dateStr);
  const dayName  = WEEKDAYS[date.getDay()];
  const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0);
  const dayEnd   = new Date(date); dayEnd.setHours(23, 59, 59, 999);

  const [doctor, booked] = await Promise.all([
    Doctor.findOne({ userId: doctorObjId }).select("availability").lean(),
    Appointment.find({
      doctorId: doctorObjId,
      date:     { $gte: dayStart, $lte: dayEnd },
      status:   { $nin: ["CANCELLED", "NO_SHOW"] },
    }).select("timeSlot").lean(),
  ]);

  const avail     = doctor?.availability?.find((a) => a.day === dayName);
  const allSlots  = avail?.slots ?? [];
  const bookedSet = new Set(booked.map((b) => b.timeSlot));
  const available = allSlots.filter((s) => !bookedSet.has(s));

  return NextResponse.json({ allSlots, available, booked: [...bookedSet] });
}
