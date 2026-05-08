import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import mongoose from "mongoose";
import Appointment from "@/models/Appointment";
import MedicalRecord from "@/models/MedicalRecord";
import Prescription from "@/models/Prescription";
import LabTest from "@/models/LabTest";
import Notification from "@/models/Notification";
import User from "@/models/User";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ appointmentId: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { appointmentId } = await params;
  const doctorId          = new mongoose.Types.ObjectId(session.user.userId);

  const body = await req.json();
  const {
    vitals,
    diagnosis,
    icdCode,
    notes,
    medicines,
    specialInstructions,
    labTests,
    referral,
    isDraft,
  } = body as {
    vitals:              { bpSystolic?: string; bpDiastolic?: string; temperature?: string; pulse?: string; spo2?: string; weight?: string; height?: string };
    diagnosis:           string;
    icdCode:             string;
    notes:               string;
    medicines:           { name: string; dosage: string; frequency: string; duration: string; instructions: string }[];
    specialInstructions: string;
    labTests:            { testName: string; priority: string; notes: string }[];
    referral?:           { departmentId: string; doctorId: string; notes: string } | null;
    isDraft:             boolean;
  };

  if (!isDraft && !diagnosis?.trim()) {
    return NextResponse.json({ error: "Diagnosis is required to complete the consultation" }, { status: 400 });
  }

  const appointment = await Appointment.findOne({ _id: appointmentId, doctorId });
  if (!appointment) {
    return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
  }

  const dbSession = await mongoose.startSession();
  try {
    dbSession.startTransaction();

    const patientId = appointment.patientId;

    // Build vitals object
    const vitalsObj: Record<string, string | number> = {};
    if (vitals?.bpSystolic && vitals?.bpDiastolic) vitalsObj.bp = `${vitals.bpSystolic}/${vitals.bpDiastolic}`;
    if (vitals?.temperature) vitalsObj.temperature = parseFloat(vitals.temperature);
    if (vitals?.pulse)       vitalsObj.pulse        = parseFloat(vitals.pulse);
    if (vitals?.spo2)        vitalsObj.spo2         = parseFloat(vitals.spo2);
    if (vitals?.weight)      vitalsObj.weight       = parseFloat(vitals.weight);
    if (vitals?.height)      vitalsObj.height       = parseFloat(vitals.height);

    // 1. Create MedicalRecord
    await MedicalRecord.create(
      [{
        patientId,
        doctorId,
        appointmentId,
        vitals:    Object.keys(vitalsObj).length ? vitalsObj : undefined,
        diagnosis: diagnosis?.trim() || undefined,
        notes:     notes?.trim()     || undefined,
      }],
      { session: dbSession }
    );

    if (!isDraft) {
      // 2. Prescription
      const validMeds = (medicines ?? []).filter((m) => m.name?.trim());
      if (validMeds.length) {
        await Prescription.create(
          [{
            appointmentId,
            doctorId,
            patientId,
            diagnosis:           diagnosis.trim(),
            icdCode:             icdCode?.trim()             || undefined,
            medicines:           validMeds,
            specialInstructions: specialInstructions?.trim() || undefined,
          }],
          { session: dbSession }
        );
      }

      // 3. Lab tests
      const validLabs = (labTests ?? []).filter((t) => t.testName?.trim());
      if (validLabs.length) {
        await LabTest.create(
          validLabs.map((t) => ({
            patientId,
            doctorId,
            appointmentId,
            testName: t.testName,
            priority: t.priority ?? "NORMAL",
            status:   "PENDING",
            notes:    t.notes?.trim() || undefined,
          })),
          { session: dbSession }
        );
      }

      // 4. Mark appointment COMPLETED + save referral notes
      appointment.status = "COMPLETED";
      if (referral?.notes?.trim()) {
        appointment.notes = referral.notes.trim();
      }
      await appointment.save({ session: dbSession });

      await dbSession.commitTransaction();

      // 5. Best-effort notifications (outside transaction)
      const notifJobs: Promise<unknown>[] = [
        Notification.create({
          userId:  patientId,
          type:    "CONSULTATION_COMPLETE",
          message: "Your consultation is complete. Check your prescriptions and any lab test orders.",
          link:    "/patient/records",
        }),
      ];

      if (validLabs.length) {
        const labStaff = await User.find({ role: "LAB_ASSISTANT", isActive: true }).select("_id").lean();
        for (const staff of labStaff) {
          notifJobs.push(
            Notification.create({
              userId:  staff._id,
              type:    "LAB_TEST_ORDERED",
              message: `New lab tests ordered. Please process them at the earliest.`,
              link:    "/lab/tests",
            })
          );
        }
      }

      await Promise.allSettled(notifJobs);

      await logAudit(session.user.userId, "CONSULTATION_COMPLETED", "Appointment", appointmentId, {
        diagnosis, hasPrescription: validMeds.length > 0, labTestCount: validLabs.length,
      });
    } else {
      await dbSession.commitTransaction();
    }

    return NextResponse.json({ ok: true, isDraft });
  } catch (err) {
    await dbSession.abortTransaction();
    console.error("[consultation/complete]", err);
    return NextResponse.json({ error: "Failed to save consultation" }, { status: 500 });
  } finally {
    dbSession.endSession();
  }
}
