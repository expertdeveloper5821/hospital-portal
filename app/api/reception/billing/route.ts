import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bill from "@/models/Bill";
import User from "@/models/User";
import mongoose from "mongoose";

// ── GET /api/reception/billing?status=&from=&to= ──────────────────────────────

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { searchParams } = req.nextUrl;
  const status = searchParams.get("status");
  const from   = searchParams.get("from");
  const to     = searchParams.get("to");

  const filter: Record<string, unknown> = {};
  if (status && ["PENDING", "PAID", "PARTIALLY_PAID"].includes(status)) {
    filter.status = status;
  }
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to) { const d = new Date(to); d.setHours(23,59,59,999); dateFilter.$lte = d; }
    filter.createdAt = dateFilter;
  }

  const bills = await Bill.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  if (!bills.length) return NextResponse.json([]);

  const patientIds = [...new Set(bills.map((b) => String(b.patientId)))].map(
    (id) => new mongoose.Types.ObjectId(id)
  );
  const patients = await User.find({ _id: { $in: patientIds } })
    .select("name email phone")
    .lean();
  const patientMap = new Map(patients.map((p) => [String(p._id), p]));

  return NextResponse.json(
    bills.map((b) => {
      const patient = patientMap.get(String(b.patientId));
      return {
        _id:          String(b._id),
        patientId:    String(b.patientId),
        patientName:  patient?.name  ?? "Unknown",
        patientPhone: patient?.phone ?? null,
        subtotal:     b.subtotal,
        discount:     b.discount,
        tax:          b.tax,
        totalAmount:  b.totalAmount,
        status:       b.status,
        paymentMode:  b.paymentMode ?? null,
        paidAt:       b.paidAt ?? null,
        createdAt:    b.createdAt,
      };
    })
  );
}

// ── POST /api/reception/billing ───────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { patientId, appointmentId, lineItems, subtotal, discount, tax, totalAmount } = await req.json();

  if (!patientId || !lineItems?.length) {
    return NextResponse.json({ error: "patientId and lineItems are required" }, { status: 400 });
  }

  let patientObjId: mongoose.Types.ObjectId;
  try { patientObjId = new mongoose.Types.ObjectId(patientId); } catch {
    return NextResponse.json({ error: "Invalid patientId" }, { status: 400 });
  }

  const bill = await Bill.create({
    patientId:     patientObjId,
    appointmentId: appointmentId ? new mongoose.Types.ObjectId(appointmentId) : undefined,
    lineItems,
    subtotal:     subtotal     ?? 0,
    discount:     discount     ?? 0,
    tax:          tax          ?? 0,
    totalAmount:  totalAmount  ?? 0,
    status:       "PENDING",
  });

  return NextResponse.json({ _id: String(bill._id) }, { status: 201 });
}
