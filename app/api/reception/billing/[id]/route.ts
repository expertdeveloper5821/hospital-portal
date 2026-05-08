import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bill from "@/models/Bill";
import User from "@/models/User";
import Patient from "@/models/Patient";
import Appointment from "@/models/Appointment";
import Doctor from "@/models/Doctor";
import Department from "@/models/Department";
import mongoose from "mongoose";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let billId: mongoose.Types.ObjectId;
  try { billId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const bill = await Bill.findById(billId).lean();
  if (!bill) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [patientUser, patientProfile] = await Promise.all([
    User.findById(bill.patientId).select("name email phone").lean(),
    Patient.findOne({ userId: bill.patientId }).select("dob gender bloodGroup address").lean(),
  ]);

  let appointmentData: any = null;
  if (bill.appointmentId) {
    const appt = await Appointment.findById(bill.appointmentId).lean();
    if (appt) {
      const [doctorUser, doctorDoc, dept] = await Promise.all([
        User.findById(appt.doctorId).select("name").lean(),
        Doctor.findOne({ userId: appt.doctorId }).select("specialization").lean(),
        Department.findById(appt.departmentId).select("name").lean(),
      ]);
      appointmentData = {
        date:           appt.date,
        timeSlot:       appt.timeSlot,
        reason:         appt.reason ?? "",
        doctorName:     doctorUser?.name ?? "",
        specialization: doctorDoc?.specialization ?? "",
        department:     dept?.name ?? "",
      };
    }
  }

  return NextResponse.json({
    _id:          String(bill._id),
    patientId:    String(bill.patientId),
    patient: {
      name:       patientUser?.name  ?? "Unknown",
      email:      patientUser?.email ?? "",
      phone:      patientUser?.phone ?? null,
      dob:        patientProfile?.dob ?? null,
      gender:     patientProfile?.gender ?? null,
      bloodGroup: patientProfile?.bloodGroup ?? null,
      address:    patientProfile?.address ?? null,
    },
    appointment:  appointmentData,
    lineItems:    bill.lineItems,
    subtotal:     bill.subtotal,
    discount:     bill.discount,
    tax:          bill.tax,
    totalAmount:  bill.totalAmount,
    status:       bill.status,
    paymentMode:  bill.paymentMode ?? null,
    paymentRef:   bill.paymentRef  ?? null,
    paidAt:       bill.paidAt      ?? null,
    createdAt:    bill.createdAt,
  });
}
