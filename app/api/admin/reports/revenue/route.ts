import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bill from "@/models/Bill";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await connectDB();
  const { searchParams } = new URL(req.url);
  const from = new Date(searchParams.get("from") ?? Date.now() - 30 * 86_400_000);
  const to   = new Date(searchParams.get("to")   ?? Date.now());
  to.setHours(23, 59, 59, 999);

  const [daily, byStatus, byMode] = await Promise.all([
    Bill.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: {
          _id:     { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          revenue: { $sum: "$totalAmount" },
          count:   { $sum: 1 },
      }},
      { $sort: { _id: 1 } },
    ]),
    Bill.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: {
          _id:   "$status",
          total: { $sum: "$totalAmount" },
          count: { $sum: 1 },
      }},
    ]),
    Bill.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to }, paymentMode: { $exists: true } } },
      { $group: {
          _id:   "$paymentMode",
          total: { $sum: "$totalAmount" },
          count: { $sum: 1 },
      }},
    ]),
  ]);

  return NextResponse.json({ daily, byStatus, byMode });
}
