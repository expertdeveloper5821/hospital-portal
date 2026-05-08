import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import mongoose from "mongoose";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ prescriptionId: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { prescriptionId } = await params;
  let rxId: mongoose.Types.ObjectId;
  try { rxId = new mongoose.Types.ObjectId(prescriptionId); } catch {
    return NextResponse.json({ error: "Invalid prescription ID" }, { status: 400 });
  }

  const { medicineName } = await req.json();
  if (!medicineName?.trim()) {
    return NextResponse.json({ error: "medicineName is required" }, { status: 400 });
  }

  const rx = await Prescription.findById(rxId);
  if (!rx) return NextResponse.json({ error: "Prescription not found" }, { status: 404 });

  const medIndex = rx.medicines.findIndex(
    (m) => m.name.toLowerCase() === (medicineName as string).toLowerCase()
  );
  if (medIndex === -1) {
    return NextResponse.json({ error: "Medicine not found in prescription" }, { status: 404 });
  }

  const now = new Date();
  if (!rx.medicines[medIndex].administeredAt) {
    rx.medicines[medIndex].administeredAt = [];
  }
  rx.medicines[medIndex].administeredAt!.push(now);
  rx.markModified("medicines");
  await rx.save();

  return NextResponse.json({
    prescriptionId: String(rx._id),
    medicineName,
    administeredAt: rx.medicines[medIndex].administeredAt!.map((d) => d.toISOString()),
  });
}
