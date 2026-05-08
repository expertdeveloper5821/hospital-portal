import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bill from "@/models/Bill";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid   = new mongoose.Types.ObjectId(session.user.userId);
  const bills = await Bill.find({ patientId: pid }).sort({ createdAt: -1 }).lean();

  return NextResponse.json(
    bills.map((b) => ({
      _id:           String(b._id),
      appointmentId: b.appointmentId ? String(b.appointmentId) : null,
      lineItems:     b.lineItems,
      subtotal:      b.subtotal,
      discount:      b.discount,
      tax:           b.tax,
      totalAmount:   b.totalAmount,
      status:        b.status,
      paymentMode:   b.paymentMode ?? null,
      paymentRef:    b.paymentRef ?? null,
      paidAt:        b.paidAt ?? null,
      createdAt:     b.createdAt,
    }))
  );
}
