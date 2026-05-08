import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import LabTest from "@/models/LabTest";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await connectDB();
  const { searchParams } = new URL(req.url);
  const from = new Date(searchParams.get("from") ?? Date.now() - 30 * 86_400_000);
  const to   = new Date(searchParams.get("to")   ?? Date.now());
  to.setHours(23, 59, 59, 999);

  const rows = await LabTest.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to } } },
    { $group: {
        _id:        "$testName",
        total:      { $sum: 1 },
        completed:  { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } },
        pending:    { $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] } },
        processing: { $sum: { $cond: [{ $eq: ["$status", "PROCESSING"] }, 1, 0] } },
        abnormal:   { $sum: { $cond: [{ $eq: ["$resultFlag", "ABNORMAL"] }, 1, 0] } },
        critical:   { $sum: { $cond: [{ $eq: ["$resultFlag", "CRITICAL"] }, 1, 0] } },
    }},
    { $sort: { total: -1 } },
  ]);

  return NextResponse.json({ rows });
}
