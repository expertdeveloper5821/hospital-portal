import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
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

  const { patientId } = await params;
  const doctorId      = new mongoose.Types.ObjectId(session.user.userId);
  const patientObjId  = new mongoose.Types.ObjectId(patientId);

  const hasAccess = await Appointment.exists({ doctorId, patientId: patientObjId });
  if (!hasAccess) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const records = await Appointment.aggregate([
    { $match: { doctorId, patientId: patientObjId } },
    { $sort: { date: -1 } },
    { $limit: 50 },
    {
      $lookup: {
        from: "medicalrecords",
        let:  { apptId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$appointmentId", "$$apptId"] } } },
          { $project: { vitals: 1, diagnosis: 1, notes: 1 } },
        ],
        as: "record",
      },
    },
    {
      $lookup: {
        from: "prescriptions",
        let:  { apptId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$appointmentId", "$$apptId"] } } },
          { $project: { medicines: 1, diagnosis: 1, icdCode: 1, specialInstructions: 1 } },
        ],
        as: "prescription",
      },
    },
    {
      $project: {
        date:         1,
        timeSlot:     1,
        type:         1,
        status:       1,
        reason:       1,
        notes:        1,
        record:       { $arrayElemAt: ["$record",       0] },
        prescription: { $arrayElemAt: ["$prescription", 0] },
      },
    },
  ]);

  return NextResponse.json(
    records.map((r) => ({
      _id:      String(r._id),
      date:     r.date,
      timeSlot: r.timeSlot,
      type:     r.type,
      status:   r.status,
      reason:   r.reason ?? "",
      notes:    r.notes  ?? "",
      record:   r.record
        ? { _id: String(r.record._id), vitals: r.record.vitals ?? null, diagnosis: r.record.diagnosis ?? "", notes: r.record.notes ?? "" }
        : null,
      prescription: r.prescription
        ? {
            _id:                String(r.prescription._id),
            diagnosis:          r.prescription.diagnosis,
            icdCode:            r.prescription.icdCode ?? null,
            medicines:          r.prescription.medicines,
            specialInstructions: r.prescription.specialInstructions ?? "",
          }
        : null,
    }))
  );
}
