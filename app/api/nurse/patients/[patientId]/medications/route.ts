import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import User from "@/models/User";
import mongoose from "mongoose";

function getTimeSlots(frequency: string): string[] {
  const f = frequency.toLowerCase();
  if (f.includes("four") || f.includes("qid") || f.includes("4 time")) return ["06:00", "12:00", "18:00", "00:00"];
  if (f.includes("three") || f.includes("tds") || f.includes("tid") || f.includes("3 time")) return ["08:00", "14:00", "20:00"];
  if (f.includes("twice") || f.includes(" bd") || f.includes("bid") || f.includes("2 time")) return ["08:00", "20:00"];
  if (f.includes("bedtime") || f.includes("night") || f.includes("hs")) return ["22:00"];
  if (f.includes("sos") || f.includes("as needed") || f.includes("prn")) return [];
  return ["08:00"];
}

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

  const prescriptions = await Prescription.find({ patientId: pid })
    .sort({ createdAt: -1 })
    .lean();

  if (!prescriptions.length) return NextResponse.json([]);

  const doctorIds = [...new Set(prescriptions.map((p) => String(p.doctorId)))];
  const doctors   = await User.find({ _id: { $in: doctorIds } }).select("name").lean();
  const doctorMap = new Map(doctors.map((d) => [String(d._id), d.name]));

  return NextResponse.json(
    prescriptions.map((p) => ({
      prescriptionId: String(p._id),
      diagnosis:      p.diagnosis,
      doctorName:     doctorMap.get(String(p.doctorId)) ?? "Unknown",
      pharmacyStatus: p.pharmacyStatus,
      createdAt:      p.createdAt,
      medicines: p.medicines.map((m) => ({
        name:           m.name,
        dosage:         m.dosage,
        frequency:      m.frequency,
        duration:       m.duration,
        instructions:   m.instructions ?? "",
        timeSlots:      getTimeSlots(m.frequency),
        administeredAt: (m.administeredAt ?? []).map((d) => d.toISOString()),
        dispensed:      p.dispensedMedicines.includes(m.name),
      })),
    }))
  );
}
