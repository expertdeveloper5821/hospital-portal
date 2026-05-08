import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Patient from "@/models/Patient";
import Appointment from "@/models/Appointment";
import Department from "@/models/Department";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ patients: [], doctors: [], appointments: [] });

  await connectDB();

  const regex = new RegExp(q, "i");

  const [patients, doctors, patientsByPhone, appointments] = await Promise.all([
    // Patients by name/email
    User.find({ role: "PATIENT", isActive: true, $or: [{ name: regex }, { email: regex }] })
      .select("name email profilePhoto")
      .limit(5)
      .lean(),

    // Doctors by name
    User.find({ role: "DOCTOR", isActive: true, name: regex })
      .select("name email profilePhoto")
      .limit(5)
      .lean(),

    // Patients by phone
    User.find({ role: "PATIENT", isActive: true, phone: regex })
      .select("name email phone profilePhoto")
      .limit(5)
      .lean(),

    // Appointments by reason
    Appointment.find({ reason: regex })
      .sort({ date: -1 })
      .limit(5)
      .lean(),
  ]);

  // Merge patients (deduplicate by _id)
  const patientMap = new Map<string, typeof patients[0]>();
  for (const p of [...patients, ...patientsByPhone]) patientMap.set(String(p._id), p);
  const allPatients = [...patientMap.values()].slice(0, 5);

  // Resolve appointment doctor/patient names
  const apptUserIds = [
    ...appointments.map((a) => a.doctorId),
    ...appointments.map((a) => a.patientId),
    ...appointments.map((a) => a.departmentId),
  ];
  const [apptUsers, apptDepts] = await Promise.all([
    User.find({ _id: { $in: apptUserIds } }).select("name").lean(),
    Department.find({ _id: { $in: appointments.map((a) => a.departmentId) } }).select("name").lean(),
  ]);
  const userMap = new Map(apptUsers.map((u) => [String(u._id), u.name]));
  const deptMap = new Map(apptDepts.map((d) => [String(d._id), d.name]));

  return NextResponse.json({
    patients: allPatients.map((p) => ({
      _id:         String(p._id),
      name:        p.name,
      email:       p.email,
      profilePhoto: p.profilePhoto ?? null,
      href:        `/admin/patients/${String(p._id)}`,
    })),
    doctors: doctors.map((d) => ({
      _id:         String(d._id),
      name:        d.name,
      email:       d.email,
      profilePhoto: d.profilePhoto ?? null,
      href:        `/admin/staff/${String(d._id)}`,
    })),
    appointments: appointments.map((a) => ({
      _id:        String(a._id),
      reason:     a.reason ?? "(no reason)",
      date:       a.date,
      timeSlot:   a.timeSlot,
      status:     a.status,
      doctor:     userMap.get(String(a.doctorId))  ?? "Unknown",
      patient:    userMap.get(String(a.patientId)) ?? "Unknown",
      department: deptMap.get(String(a.departmentId)) ?? "",
      href:       `/admin/appointments?id=${String(a._id)}`,
    })),
  });
}
