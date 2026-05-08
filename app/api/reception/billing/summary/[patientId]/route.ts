import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import Doctor from "@/models/Doctor";
import LabTest from "@/models/LabTest";
import Prescription from "@/models/Prescription";
import Medicine from "@/models/Medicine";
import mongoose from "mongoose";

const DEFAULT_LAB_FEE = 500; // ₹ per test when no catalog price exists

export async function GET(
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

  const apptIdParam = req.nextUrl.searchParams.get("appointmentId");
  let appointment: any;

  if (apptIdParam) {
    try {
      appointment = await Appointment.findOne({
        _id: new mongoose.Types.ObjectId(apptIdParam),
        patientId: patientObjId,
      }).lean();
    } catch { /* fall through to latest */ }
  }

  if (!appointment) {
    appointment = await Appointment.findOne({
      patientId: patientObjId,
      status: { $in: ["COMPLETED", "CONFIRMED"] },
    })
      .sort({ date: -1 })
      .lean();
  }

  const lineItems: { description: string; quantity: number; unitPrice: number; total: number; category: string }[] = [];

  // ── Consultation fee ──────────────────────────────────────────────────────
  if (appointment) {
    const doctor = await Doctor.findOne({ userId: appointment.doctorId })
      .select("consultationFee")
      .lean();

    if (doctor) {
      lineItems.push({
        category:    "consultation",
        description: "Consultation Fee",
        quantity:    1,
        unitPrice:   doctor.consultationFee,
        total:       doctor.consultationFee,
      });
    }

    // ── Lab test charges ──────────────────────────────────────────────────
    const labs = await LabTest.find({ appointmentId: appointment._id }).lean();
    for (const lab of labs) {
      lineItems.push({
        category:    "lab",
        description: `Lab Test: ${lab.testName}`,
        quantity:    1,
        unitPrice:   DEFAULT_LAB_FEE,
        total:       DEFAULT_LAB_FEE,
      });
    }

    // ── Medicine charges from prescriptions ───────────────────────────────
    const prescriptions = await Prescription.find({ appointmentId: appointment._id }).lean();
    const medicineNames = prescriptions.flatMap((p) => p.medicines.map((m) => m.name));

    if (medicineNames.length > 0) {
      const medicineRecords = await Medicine.find({
        name: { $in: medicineNames.map((n) => new RegExp(`^${n}$`, "i")) },
      })
        .select("name pricePerUnit")
        .lean();

      const priceMap = new Map(medicineRecords.map((m) => [m.name.toLowerCase(), m.pricePerUnit]));

      for (const rx of prescriptions) {
        for (const med of rx.medicines) {
          const price = priceMap.get(med.name.toLowerCase()) ?? 0;
          if (price > 0) {
            lineItems.push({
              category:    "medicine",
              description: `${med.name} (${med.dosage} · ${med.frequency})`,
              quantity:    1,
              unitPrice:   price,
              total:       price,
            });
          }
        }
      }
    }
  }

  return NextResponse.json({
    appointmentId: appointment ? String(appointment._id) : null,
    appointmentDate: appointment?.date ?? null,
    lineItems,
  });
}
