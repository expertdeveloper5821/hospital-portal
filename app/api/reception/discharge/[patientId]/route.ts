import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bed from "@/models/Bed";
import Bill from "@/models/Bill";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
import Doctor from "@/models/Doctor";
import MedicalRecord from "@/models/MedicalRecord";
import mongoose from "mongoose";

// ── GET /api/reception/discharge/[patientId] ─────────────────────────────────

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
  let patientObjId: mongoose.Types.ObjectId;
  try { patientObjId = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patientId" }, { status: 400 });
  }

  const [bed, unpaidBills, patientUser, recentAppt] = await Promise.all([
    Bed.findOne({ patientId: patientObjId, status: "OCCUPIED" }).lean(),
    Bill.find({ patientId: patientObjId, status: { $in: ["PENDING", "PARTIALLY_PAID"] } })
      .select("totalAmount status createdAt")
      .lean(),
    User.findById(patientObjId).select("name phone email").lean(),
    Appointment.findOne({ patientId: patientObjId, status: { $in: ["CONFIRMED","COMPLETED"] } })
      .sort({ date: -1 })
      .lean(),
  ]);

  let followUpDoctors: any[] = [];
  if (recentAppt) {
    const deptDoctors = await Doctor.find({ departmentId: recentAppt.departmentId })
      .select("userId specialization")
      .lean();
    const doctorUserIds = deptDoctors.map((d) => d.userId);
    const doctorUsers = await User.find({ _id: { $in: doctorUserIds }, isActive: true })
      .select("name")
      .lean();
    const userMap = new Map(doctorUsers.map((u) => [String(u._id), u.name]));
    followUpDoctors = deptDoctors.map((d) => ({
      userId: String(d.userId),
      name:   userMap.get(String(d.userId)) ?? "",
      specialization: d.specialization,
    }));
  }

  return NextResponse.json({
    patient: patientUser
      ? { _id: patientId, name: patientUser.name, phone: patientUser.phone, email: patientUser.email }
      : null,
    bed: bed
      ? { _id: String(bed._id), ward: bed.ward, bedNumber: bed.bedNumber, admittedAt: bed.admittedAt ?? null }
      : null,
    unpaidBills: unpaidBills.map((b) => ({
      _id: String(b._id), totalAmount: b.totalAmount, status: b.status, createdAt: b.createdAt,
    })),
    appointmentId: recentAppt ? String(recentAppt._id) : null,
    followUpDoctors,
  });
}

// ── POST /api/reception/discharge/[patientId] ────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { patientId } = await params;
  let patientObjId: mongoose.Types.ObjectId;
  try { patientObjId = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patientId" }, { status: 400 });
  }

  const { condition, followUpDate, followUpDoctorId, appointmentId } = await req.json();

  const results = await Promise.allSettled([
    // Free the bed
    Bed.findOneAndUpdate(
      { patientId: patientObjId, status: "OCCUPIED" },
      { $set: { status: "AVAILABLE", patientId: null, admittedAt: undefined } }
    ),
    // Mark appointment completed
    appointmentId
      ? Appointment.findByIdAndUpdate(appointmentId, { $set: { status: "COMPLETED" } })
      : Promise.resolve(null),
    // Store discharge note in MedicalRecord
    (async () => {
      if (!appointmentId) return;
      const appt = await Appointment.findById(appointmentId).lean();
      if (!appt) return;
      const noteParts = [`Condition at discharge: ${condition ?? "Stable"}`];
      if (followUpDate) noteParts.push(`Follow-up: ${new Date(followUpDate).toDateString()}`);
      if (followUpDoctorId) {
        const fu = await User.findById(followUpDoctorId).select("name").lean();
        if (fu) noteParts.push(`Follow-up doctor: ${fu.name}`);
      }
      await MedicalRecord.create({
        patientId:     patientObjId,
        doctorId:      appt.doctorId,
        appointmentId: appt._id,
        notes:         noteParts.join("\n"),
        diagnosis:     "Discharge summary",
      });
    })(),
  ]);

  const bedResult = results[0];
  if (bedResult.status === "rejected") {
    return NextResponse.json({ error: "Failed to free bed" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
