import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bed from "@/models/Bed";
import User from "@/models/User";
import Patient from "@/models/Patient";
import MedicalRecord from "@/models/MedicalRecord";
import mongoose from "mongoose";
import { differenceInYears, differenceInDays } from "date-fns";

function isAbnormal(vitals: {
  bp?: string; temperature?: number; pulse?: number; spo2?: number;
} | null | undefined): boolean {
  if (!vitals) return false;
  if (vitals.bp) {
    const [sys, dia] = vitals.bp.split("/").map(Number);
    if (!isNaN(sys) && (sys > 140 || sys < 90)) return true;
    if (!isNaN(dia) && (dia > 90 || dia < 60)) return true;
  }
  if (vitals.temperature && (vitals.temperature > 38.5 || vitals.temperature < 36)) return true;
  if (vitals.pulse && (vitals.pulse > 100 || vitals.pulse < 60)) return true;
  if (vitals.spo2 && vitals.spo2 < 95) return true;
  return false;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const ward = req.nextUrl.searchParams.get("ward");
  const filter: Record<string, unknown> = {};
  if (ward) filter.ward = ward;

  const beds = await Bed.find(filter).sort({ bedNumber: 1 }).lean();

  const occupiedBeds = beds.filter((b) => b.status === "OCCUPIED" && b.patientId);
  const patientUserIds = occupiedBeds.map((b) => b.patientId as mongoose.Types.ObjectId);

  const [users, patients, latestVitals] = await Promise.all([
    User.find({ _id: { $in: patientUserIds } }).select("name profilePhoto").lean(),
    Patient.find({ userId: { $in: patientUserIds } }).select("userId dob").lean(),
    MedicalRecord.aggregate([
      {
        $match: {
          patientId: { $in: patientUserIds },
          vitals:    { $exists: true, $ne: null },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id:         "$patientId",
          lastVitalsAt: { $first: "$createdAt" },
          vitals:      { $first: "$vitals" },
        },
      },
    ]),
  ]);

  const userMap    = new Map(users.map((u) => [String(u._id), u]));
  const patientMap = new Map(patients.map((p) => [String(p.userId), p]));
  const vitalsMap  = new Map(latestVitals.map((v) => [String(v._id), v]));

  const now = new Date();

  return NextResponse.json(
    beds.map((bed) => {
      const base = {
        _id:       String(bed._id),
        bedNumber: bed.bedNumber,
        ward:      bed.ward,
        status:    bed.status,
        patient:   null as null | {
          _id: string; name: string; age: number | null; profilePhoto: string | null;
          daysAdmitted: number; lastVitalsAt: string | null; vitalsAbnormal: boolean;
        },
      };

      if (bed.status !== "OCCUPIED" || !bed.patientId) return base;

      const pid       = String(bed.patientId);
      const user      = userMap.get(pid);
      const patient   = patientMap.get(pid);
      const vitalsRec = vitalsMap.get(pid);

      const age = patient?.dob
        ? differenceInYears(now, new Date(patient.dob))
        : null;

      const daysAdmitted = bed.admittedAt
        ? differenceInDays(now, new Date(bed.admittedAt))
        : 0;

      const lastVitalsAt   = vitalsRec?.lastVitalsAt ? String(vitalsRec.lastVitalsAt) : null;
      const vitalsAbnormal = isAbnormal(vitalsRec?.vitals);

      return {
        ...base,
        patient: {
          _id:          pid,
          name:         user?.name ?? "Unknown",
          age,
          profilePhoto: user?.profilePhoto ?? null,
          daysAdmitted,
          lastVitalsAt,
          vitalsAbnormal,
        },
      };
    })
  );
}
