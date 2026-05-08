import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const userId = new mongoose.Types.ObjectId(session.user.userId);
  const doctor = await Doctor.findOne({ userId })
    .populate("departmentId", "name")
    .lean();

  if (!doctor) {
    return NextResponse.json({ error: "Doctor profile not found" }, { status: 404 });
  }

  return NextResponse.json({
    availability:    doctor.availability,
    specialization:  doctor.specialization,
    licenseNo:       doctor.licenseNo,
    consultationFee: doctor.consultationFee,
    bio:             doctor.bio ?? null,
    department:      (doctor.departmentId as any)?.name ?? null,
  });
}
