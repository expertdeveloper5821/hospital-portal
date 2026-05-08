import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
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
  let medId: mongoose.Types.ObjectId;
  try { medId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const body = await req.json();
  const update: Record<string, unknown> = {};

  if (body.name          !== undefined) update.name          = String(body.name).trim();
  if (body.genericName   !== undefined) update.genericName   = body.genericName?.trim() || undefined;
  if (body.category      !== undefined) update.category      = String(body.category).trim();
  if (body.manufacturer  !== undefined) update.manufacturer  = body.manufacturer?.trim() || undefined;
  if (body.stock         !== undefined) update.stock         = Number(body.stock);
  if (body.unit          !== undefined) update.unit          = String(body.unit).trim();
  if (body.pricePerUnit  !== undefined) update.pricePerUnit  = Number(body.pricePerUnit);
  if (body.expiryDate    !== undefined) update.expiryDate    = new Date(body.expiryDate);
  if (body.lowStockThreshold !== undefined) update.lowStockThreshold = Number(body.lowStockThreshold);

  const med = await Medicine.findByIdAndUpdate(medId, { $set: update }, { new: true });
  if (!med) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ _id: String(med._id), name: med.name, stock: med.stock });
}
