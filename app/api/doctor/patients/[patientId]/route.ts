import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
import Patient from "@/models/Patient";
import Prescription from "@/models/Prescription";
import mongoose from "mongoose";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { patientId }  = await params;
  const doctorId       = new mongoose.Types.ObjectId(session.user.userId);
  let   patientObjId: mongoose.Types.ObjectId;
  try { patientObjId = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patient id" }, { status: 400 });
  }

  // Access control: this doctor must have seen this patient
  const hasAccess = await Appointment.exists({ doctorId, patientId: patientObjId });
  if (!hasAccess) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [user, profile, visitStats, recentPrescriptions] = await Promise.all([
    User.findById(patientObjId).select("name email profilePhoto phone").lean(),
    Patient.findOne({ userId: patientObjId }).lean(),
    Appointment.aggregate([
      { $match: { doctorId, patientId: patientObjId } },
      { $group: { _id: null, total: { $sum: 1 }, lastVisit: { $max: "$date" } } },
    ]),
    Prescription.find({ doctorId, patientId: patientObjId })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean(),
  ]);

  const stats = visitStats[0] ?? { total: 0, lastVisit: null };

  return NextResponse.json({
    _id:          String(patientObjId),
    name:         (user as any)?.name         ?? "Unknown",
    email:        (user as any)?.email        ?? "",
    phone:        (user as any)?.phone        ?? null,
    profilePhoto: (user as any)?.profilePhoto ?? null,
    profile: profile
      ? {
          dob:               profile.dob,
          gender:            profile.gender,
          bloodGroup:        profile.bloodGroup,
          address:           profile.address,
          emergencyContact:  profile.emergencyContact,
          allergies:         profile.allergies,
          chronicConditions: profile.chronicConditions,
        }
      : null,
    totalVisits:  stats.total,
    lastVisit:    stats.lastVisit,
    currentMeds:  recentPrescriptions.flatMap((p) =>
      p.medicines.map((m: any) => ({ name: m.name, dosage: m.dosage, frequency: m.frequency }))
    ).slice(0, 8),
  });
}
