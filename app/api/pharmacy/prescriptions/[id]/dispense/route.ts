import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import Prescription from "@/models/Prescription";
import Medicine from "@/models/Medicine";
import mongoose from "mongoose";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let rxId: mongoose.Types.ObjectId;
  try { rxId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const { medicineNames, note } = await req.json();
  if (!Array.isArray(medicineNames) || medicineNames.length === 0) {
    return NextResponse.json({ error: "medicineNames array is required" }, { status: 400 });
  }

  const rx = await Prescription.findById(rxId);
  if (!rx) return NextResponse.json({ error: "Prescription not found" }, { status: 404 });

  // Merge newly dispensed into existing set
  const alreadyDispensed = new Set(rx.dispensedMedicines ?? []);
  for (const name of medicineNames) alreadyDispensed.add(name);

  const allMedNames  = rx.medicines.map((m) => m.name);
  const dispensedArr = [...alreadyDispensed];

  const allDispensed = allMedNames.every((n) => alreadyDispensed.has(n));
  const anyDispensed = dispensedArr.length > 0;

  rx.dispensedMedicines = dispensedArr;
  rx.pharmacyStatus     = allDispensed ? "FULFILLED" : anyDispensed ? "PARTIAL" : "PENDING";
  if (note?.trim()) rx.dispensingNote = note.trim();
  if (allDispensed) rx.dispensedAt = new Date();
  await rx.save();

  // Subtract stock for each newly dispensed medicine (-1 unit each)
  const newlyDispensed = medicineNames.filter((n: string) => !rx.dispensedMedicines.includes(n) === false);
  await Promise.allSettled(
    newlyDispensed.map((name: string) =>
      Medicine.findOneAndUpdate(
        { name: new RegExp(`^${name}$`, "i"), stock: { $gt: 0 } },
        { $inc: { stock: -1 } }
      )
    )
  );

  await logAudit(session.user.userId, "MEDICINE_DISPENSED", "Prescription", String(rx._id), {
    medicineNames, pharmacyStatus: rx.pharmacyStatus,
  });

  return NextResponse.json({
    _id:                String(rx._id),
    pharmacyStatus:     rx.pharmacyStatus,
    dispensedMedicines: rx.dispensedMedicines,
    dispensedAt:        rx.dispensedAt ?? null,
  });
}
