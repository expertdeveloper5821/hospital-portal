import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import User from "@/models/User";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid = new mongoose.Types.ObjectId(session.user.userId);

  const prescriptions = await Prescription.find({ patientId: pid })
    .sort({ createdAt: -1 })
    .lean();

  if (!prescriptions.length) return NextResponse.json([]);

  const doctorIds = [...new Set(prescriptions.map((p) => String(p.doctorId)))];
  const doctors   = await User.find({ _id: { $in: doctorIds } }).select("name").lean();
  const doctorMap = new Map(doctors.map((d) => [String(d._id), d.name]));

  return NextResponse.json(
    prescriptions.map((p) => ({
      _id:                 String(p._id),
      diagnosis:           p.diagnosis,
      icdCode:             p.icdCode ?? null,
      specialInstructions: p.specialInstructions ?? null,
      pharmacyStatus:      p.pharmacyStatus,
      dispensedMedicines:  p.dispensedMedicines,
      dispensedAt:         p.dispensedAt ?? null,
      doctorName:          doctorMap.get(String(p.doctorId)) ?? "Unknown",
      medicines:           p.medicines.map((m) => ({
        name:         m.name,
        dosage:       m.dosage,
        frequency:    m.frequency,
        duration:     m.duration,
        instructions: m.instructions ?? "",
      })),
      createdAt: p.createdAt,
    }))
  );
}
