import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Medicine from "@/models/Medicine";
import mongoose from "mongoose";

const ADD_REASONS    = new Set(["RESTOCK", "RETURN"]);
const REMOVE_REASONS = new Set(["WRITEOFF", "DISPENSED"]);

export async function POST(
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

  const { reason, quantity } = await req.json();
  if (!reason || (!ADD_REASONS.has(reason) && !REMOVE_REASONS.has(reason))) {
    return NextResponse.json({ error: "reason must be RESTOCK, RETURN, WRITEOFF, or DISPENSED" }, { status: 400 });
  }

  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return NextResponse.json({ error: "quantity must be a positive number" }, { status: 400 });
  }

  const delta    = ADD_REASONS.has(reason) ? qty : -qty;
  const medicine = await Medicine.findById(medId);
  if (!medicine) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (delta < 0 && medicine.stock + delta < 0) {
    return NextResponse.json({ error: "Insufficient stock for this adjustment" }, { status: 422 });
  }

  medicine.stock = medicine.stock + delta;
  await medicine.save();

  return NextResponse.json({ _id: String(medicine._id), stock: medicine.stock });
}
