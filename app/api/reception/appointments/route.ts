import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import Notification from "@/models/Notification";
import User from "@/models/User";
import Department from "@/models/Department";
import Patient from "@/models/Patient";
import mongoose from "mongoose";

// ── GET /api/reception/appointments?date=YYYY-MM-DD ─────────────────────────

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const dateStr = req.nextUrl.searchParams.get("date");
  const date    = dateStr ? new Date(dateStr) : new Date();
  const start   = new Date(date); start.setHours(0,0,0,0);
  const end     = new Date(date); end.setHours(23,59,59,999);

  const appts = await Appointment.find({ date: { $gte: start, $lte: end } })
    .sort({ timeSlot: 1 })
    .lean();

  if (!appts.length) return NextResponse.json([]);

  const patientIds   = appts.map((a) => a.patientId);
  const doctorIds    = appts.map((a) => a.doctorId);
  const departmentIds = appts.map((a) => a.departmentId);

  const [patientUsers, doctorUsers, departments, patientProfiles] = await Promise.all([
    User.find({ _id: { $in: patientIds } }).select("name phone profilePhoto email").lean(),
    User.find({ _id: { $in: doctorIds  } }).select("name profilePhoto").lean(),
    Department.find({ _id: { $in: departmentIds } }).select("name").lean(),
    Patient.find({ userId: { $in: patientIds } }).select("userId dob bloodGroup gender").lean(),
  ]);

  const patientMap  = new Map(patientUsers.map((u) => [String(u._id), u]));
  const doctorMap   = new Map(doctorUsers.map((u) => [String(u._id), u]));
  const deptMap     = new Map(departments.map((d) => [String(d._id), d]));
  const profileMap  = new Map(patientProfiles.map((p) => [String(p.userId), p]));

  return NextResponse.json(
    appts.map((a) => {
      const patient = patientMap.get(String(a.patientId));
      const doctor  = doctorMap.get(String(a.doctorId));
      const dept    = deptMap.get(String(a.departmentId));
      const profile = profileMap.get(String(a.patientId));
      return {
        _id:            String(a._id),
        date:           a.date,
        timeSlot:       a.timeSlot,
        type:           a.type,
        status:         a.status,
        reason:         a.reason ?? "",
        patientId:      String(a.patientId),
        patient: patient ? {
          name:         patient.name,
          phone:        patient.phone ?? null,
          email:        patient.email,
          profilePhoto: patient.profilePhoto ?? null,
          dob:          profile?.dob ?? null,
          bloodGroup:   profile?.bloodGroup ?? null,
          gender:       profile?.gender ?? null,
        } : null,
        doctorId:       String(a.doctorId),
        doctor:         doctor ? { name: doctor.name, profilePhoto: doctor.profilePhoto ?? null } : null,
        departmentId:   String(a.departmentId),
        departmentName: dept?.name ?? "",
      };
    })
  );
}

// ── POST /api/reception/appointments ─────────────────────────────────────────

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { patientId, doctorId, departmentId, date, timeSlot, type, reason } = await req.json();

  if (!patientId || !doctorId || !departmentId || !date || !timeSlot) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  let patientObjId: mongoose.Types.ObjectId;
  let doctorObjId:  mongoose.Types.ObjectId;
  let deptObjId:    mongoose.Types.ObjectId;
  try {
    patientObjId = new mongoose.Types.ObjectId(patientId);
    doctorObjId  = new mongoose.Types.ObjectId(doctorId);
    deptObjId    = new mongoose.Types.ObjectId(departmentId);
  } catch {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  const apptDate = new Date(date);
  const dayStart = new Date(apptDate); dayStart.setHours(0,0,0,0);
  const dayEnd   = new Date(apptDate); dayEnd.setHours(23,59,59,999);

  // Conflict check
  const conflict = await Appointment.exists({
    doctorId: doctorObjId,
    date:     { $gte: dayStart, $lte: dayEnd },
    timeSlot,
    status:   { $nin: ["CANCELLED","NO_SHOW"] },
  });
  if (conflict) {
    return NextResponse.json({ error: "This slot is already booked" }, { status: 409 });
  }

  const appt = await Appointment.create({
    patientId:    patientObjId,
    doctorId:     doctorObjId,
    departmentId: deptObjId,
    date:         apptDate,
    timeSlot,
    type:   type ?? "SCHEDULED",
    status: "PENDING",
    reason: reason?.trim() ?? "",
  });

  // Best-effort notification for the doctor
  const [patientUser, dept] = await Promise.all([
    User.findById(patientObjId).select("name").lean(),
    Department.findById(deptObjId).select("name").lean(),
  ]);
  await Notification.create({
    userId:  doctorObjId,
    type:    "APPOINTMENT_BOOKED",
    message: `New appointment: ${patientUser?.name ?? "Patient"} on ${apptDate.toDateString()} at ${timeSlot}`,
    link:    `/doctor/consultation/${String(appt._id)}`,
  }).catch(() => { /* best effort */ });

  return NextResponse.json({
    _id:          String(appt._id),
    date:         appt.date,
    timeSlot:     appt.timeSlot,
    type:         appt.type,
    status:       appt.status,
    departmentName: dept?.name ?? "",
  }, { status: 201 });
}
