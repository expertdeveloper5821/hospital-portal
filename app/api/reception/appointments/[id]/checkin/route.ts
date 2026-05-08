import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import mongoose from "mongoose";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let apptId: mongoose.Types.ObjectId;
  try { apptId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const appt = await Appointment.findOneAndUpdate(
    { _id: apptId, status: { $in: ["PENDING"] } },
    { $set: { status: "CONFIRMED" } },
    { new: true }
  );

  if (!appt) {
    return NextResponse.json({ error: "Appointment not found or already processed" }, { status: 404 });
  }

  return NextResponse.json({ _id: String(appt._id), status: appt.status });
}
