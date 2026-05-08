import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import Bill from "@/models/Bill";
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
  let billId: mongoose.Types.ObjectId;
  try { billId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const { paymentMode, paymentRef } = await req.json();
  if (!paymentMode || !["CASH", "CARD", "UPI"].includes(paymentMode)) {
    return NextResponse.json({ error: "Valid paymentMode (CASH, CARD, UPI) is required" }, { status: 400 });
  }

  const bill = await Bill.findOneAndUpdate(
    { _id: billId, status: { $ne: "PAID" } },
    {
      $set: {
        status:      "PAID",
        paymentMode,
        paymentRef:  paymentRef?.trim() || undefined,
        paidAt:      new Date(),
      },
    },
    { new: true }
  );

  if (!bill) {
    return NextResponse.json({ error: "Bill not found or already paid" }, { status: 404 });
  }

  await logAudit(session.user.userId, "BILL_PAID", "Bill", String(bill._id), {
    totalAmount: bill.totalAmount, paymentMode, paymentRef: paymentRef ?? null,
  });

  return NextResponse.json({
    _id:         String(bill._id),
    status:      bill.status,
    paymentMode: bill.paymentMode,
    paidAt:      bill.paidAt,
  });
}
