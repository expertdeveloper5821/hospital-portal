import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import Appointment from "@/models/Appointment";
import Notification from "@/models/Notification";
import User from "@/models/User";
import Department from "@/models/Department";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid    = new mongoose.Types.ObjectId(session.user.userId);
  const status = req.nextUrl.searchParams.get("status");

  const filter: Record<string, unknown> = { patientId: pid };
  if (status) filter.status = status;

  const appts = await Appointment.find(filter)
    .sort({ date: -1, timeSlot: -1 })
    .lean();

  if (!appts.length) return NextResponse.json([]);

  const doctorIds = appts.map((a) => a.doctorId);
  const deptIds   = appts.map((a) => a.departmentId);

  const [doctors, departments] = await Promise.all([
    User.find({ _id: { $in: doctorIds } }).select("name profilePhoto").lean(),
    Department.find({ _id: { $in: deptIds } }).select("name").lean(),
  ]);

  const doctorMap = new Map(doctors.map((d) => [String(d._id), d]));
  const deptMap   = new Map(departments.map((d) => [String(d._id), d.name]));

  return NextResponse.json(
    appts.map((a) => {
      const doc = doctorMap.get(String(a.doctorId));
      return {
        _id:            String(a._id),
        date:           a.date,
        timeSlot:       a.timeSlot,
        status:         a.status,
        type:           a.type,
        reason:         a.reason ?? "",
        doctorName:     doc?.name ?? "Unknown",
        doctorPhoto:    doc?.profilePhoto ?? null,
        departmentName: deptMap.get(String(a.departmentId)) ?? "",
        departmentId:   String(a.departmentId),
        doctorId:       String(a.doctorId),
        createdAt:      a.createdAt,
      };
    })
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid = new mongoose.Types.ObjectId(session.user.userId);

  const { doctorId, departmentId, date, timeSlot, reason } = await req.json();

  if (!doctorId || !departmentId || !date || !timeSlot) {
    return NextResponse.json({ error: "doctorId, departmentId, date and timeSlot are required" }, { status: 400 });
  }

  let doctorObjId: mongoose.Types.ObjectId;
  let deptObjId:   mongoose.Types.ObjectId;
  try {
    doctorObjId = new mongoose.Types.ObjectId(doctorId);
    deptObjId   = new mongoose.Types.ObjectId(departmentId);
  } catch {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  const apptDate = new Date(date);
  const dayStart = new Date(apptDate); dayStart.setHours(0, 0, 0, 0);
  const dayEnd   = new Date(apptDate); dayEnd.setHours(23, 59, 59, 999);

  const conflict = await Appointment.exists({
    doctorId: doctorObjId,
    date:     { $gte: dayStart, $lte: dayEnd },
    timeSlot,
    status:   { $nin: ["CANCELLED", "NO_SHOW"] },
  });

  if (conflict) {
    return NextResponse.json({ error: "This slot is already booked" }, { status: 409 });
  }

  const appt = await Appointment.create({
    patientId:    pid,
    doctorId:     doctorObjId,
    departmentId: deptObjId,
    date:         apptDate,
    timeSlot,
    type:   "SCHEDULED",
    status: "PENDING",
    reason: reason?.trim() ?? "",
  });

  const [patientUser, dept] = await Promise.all([
    User.findById(pid).select("name").lean(),
    Department.findById(deptObjId).select("name").lean(),
  ]);

  await Notification.create({
    userId:  doctorObjId,
    type:    "APPOINTMENT_BOOKED",
    message: `New appointment: ${patientUser?.name ?? "Patient"} on ${apptDate.toDateString()} at ${timeSlot}`,
    link:    `/doctor/consultation/${String(appt._id)}`,
  }).catch(() => {});

  await logAudit(session.user.userId, "APPOINTMENT_BOOKED", "Appointment", String(appt._id), {
    doctorId, departmentId, date, timeSlot,
  });

  return NextResponse.json({
    _id:            String(appt._id),
    date:           appt.date,
    timeSlot:       appt.timeSlot,
    type:           appt.type,
    status:         appt.status,
    reason:         appt.reason,
    departmentName: dept?.name ?? "",
    doctorId:       String(appt.doctorId),
  }, { status: 201 });
}
