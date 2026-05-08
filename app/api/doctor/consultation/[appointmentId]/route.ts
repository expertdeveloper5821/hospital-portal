import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
import Patient from "@/models/Patient";
import MedicalRecord from "@/models/MedicalRecord";
import Prescription from "@/models/Prescription";
import Department from "@/models/Department";
import Doctor from "@/models/Doctor";
import mongoose from "mongoose";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ appointmentId: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { appointmentId } = await params;
  const doctorUserId      = new mongoose.Types.ObjectId(session.user.userId);

  const appointment = await Appointment.findOne({
    _id:      appointmentId,
    doctorId: doctorUserId,
  }).lean();

  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const [
    patientUser,
    patientProfile,
    history,
    prescriptions,
    departments,
    prevVisitCount,
    myDoctor,
  ] = await Promise.all([
    User.findById(appointment.patientId).select("name email profilePhoto").lean(),
    Patient.findOne({ userId: appointment.patientId }).lean(),
    MedicalRecord.find({ patientId: appointment.patientId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("doctorId", "name")
      .lean(),
    Prescription.find({ patientId: appointment.patientId })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean(),
    Department.find().select("name").sort({ name: 1 }).lean(),
    MedicalRecord.countDocuments({ patientId: appointment.patientId }),
    Doctor.findOne({ userId: doctorUserId }).select("departmentId").lean(),
  ]);

  return NextResponse.json({
    appointment: {
      _id:          String(appointment._id),
      date:         appointment.date,
      timeSlot:     appointment.timeSlot,
      type:         appointment.type,
      reason:       appointment.reason ?? "",
      notes:        appointment.notes  ?? "",
      status:       appointment.status,
      departmentId: String(appointment.departmentId),
    },
    patient: {
      _id:          String(appointment.patientId),
      name:         (patientUser as any)?.name        ?? "Unknown",
      email:        (patientUser as any)?.email       ?? "",
      profilePhoto: (patientUser as any)?.profilePhoto ?? null,
      profile: patientProfile
        ? {
            dob:               patientProfile.dob,
            gender:            patientProfile.gender,
            bloodGroup:        patientProfile.bloodGroup,
            allergies:         patientProfile.allergies,
            chronicConditions: patientProfile.chronicConditions,
          }
        : null,
    },
    history: history.map((r) => ({
      _id:       String(r._id),
      diagnosis: r.diagnosis ?? "",
      notes:     r.notes ?? "",
      vitals:    r.vitals ?? null,
      doctor:    (r.doctorId as any)?.name ?? "—",
      createdAt: r.createdAt,
    })),
    prescriptions: prescriptions.map((p) => ({
      _id:       String(p._id),
      diagnosis: p.diagnosis,
      medicines: p.medicines,
      createdAt: p.createdAt,
    })),
    departments:   departments.map((d) => ({ _id: String(d._id), name: d.name })),
    prevVisitCount,
    myDepartmentId: myDoctor ? String(myDoctor.departmentId) : null,
  });
}
