import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import Prescription from "@/models/Prescription";
import LabTest from "@/models/LabTest";
import Bill from "@/models/Bill";
import User from "@/models/User";
import Department from "@/models/Department";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid = new mongoose.Types.ObjectId(session.user.userId);
  const now = new Date();

  const [appointments, prescriptions, labs, bills] = await Promise.all([
    Appointment.find({
      patientId: pid,
      date:      { $gte: now },
      status:    { $in: ["PENDING", "CONFIRMED"] },
    }).sort({ date: 1, timeSlot: 1 }).limit(3).lean(),

    Prescription.find({ patientId: pid })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),

    LabTest.find({ patientId: pid })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),

    Bill.find({ patientId: pid, status: "PENDING" })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  // Populate doctors and departments for appointments
  const doctorIds = [...new Set([
    ...appointments.map((a) => String(a.doctorId)),
    ...prescriptions.map((p) => String(p.doctorId)),
    ...labs.map((l) => String(l.doctorId)),
  ])];
  const deptIds = appointments.map((a) => String(a.departmentId));

  const [doctors, departments] = await Promise.all([
    User.find({ _id: { $in: doctorIds } }).select("name").lean(),
    Department.find({ _id: { $in: deptIds } }).select("name").lean(),
  ]);

  const doctorMap = new Map(doctors.map((d) => [String(d._id), d.name]));
  const deptMap   = new Map(departments.map((d) => [String(d._id), d.name]));

  const totalOutstanding = bills.reduce((s, b) => s + b.totalAmount, 0);

  return NextResponse.json({
    upcomingAppointments: appointments.map((a) => ({
      _id:            String(a._id),
      date:           a.date,
      timeSlot:       a.timeSlot,
      status:         a.status,
      type:           a.type,
      reason:         a.reason ?? "",
      doctorName:     doctorMap.get(String(a.doctorId)) ?? "Unknown",
      departmentName: deptMap.get(String(a.departmentId)) ?? "",
    })),
    activePrescriptions: prescriptions.map((p) => ({
      _id:        String(p._id),
      diagnosis:  p.diagnosis,
      doctorName: doctorMap.get(String(p.doctorId)) ?? "Unknown",
      medicines:  p.medicines.map((m) => ({ name: m.name, dosage: m.dosage, frequency: m.frequency })),
      pharmacyStatus: p.pharmacyStatus,
      createdAt:  p.createdAt,
    })),
    recentLabs: labs.map((l) => ({
      _id:        String(l._id),
      testName:   l.testName,
      status:     l.status,
      resultFlag: l.resultFlag ?? null,
      priority:   l.priority,
      doctorName: doctorMap.get(String(l.doctorId)) ?? "Unknown",
      createdAt:  l.createdAt,
    })),
    unpaidBills: bills.map((b) => ({
      _id:         String(b._id),
      totalAmount: b.totalAmount,
      createdAt:   b.createdAt,
    })),
    totalOutstanding,
  });
}
