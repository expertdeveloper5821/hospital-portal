import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bed from "@/models/Bed";
import type { BedStats } from "@/types";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["SUPER_ADMIN", "RECEPTIONIST", "NURSE"].includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await connectDB();

    const agg = await Bed.aggregate([
      {
        $group: {
          _id:         "$ward",
          total:       { $sum: 1 },
          available:   { $sum: { $cond: [{ $eq: ["$status", "AVAILABLE"] },   1, 0] } },
          occupied:    { $sum: { $cond: [{ $eq: ["$status", "OCCUPIED"] },     1, 0] } },
          maintenance: { $sum: { $cond: [{ $eq: ["$status", "MAINTENANCE"] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const byWard = (agg as Array<{ _id: string; total: number; available: number; occupied: number; maintenance: number }>).map((w) => ({
      ward: w._id, total: w.total, available: w.available,
      occupied: w.occupied, maintenance: w.maintenance,
    }));

    const stats: BedStats = {
      total:       byWard.reduce((s, w) => s + w.total,       0),
      available:   byWard.reduce((s, w) => s + w.available,   0),
      occupied:    byWard.reduce((s, w) => s + w.occupied,    0),
      maintenance: byWard.reduce((s, w) => s + w.maintenance, 0),
      byWard,
    };

    return NextResponse.json(stats);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
