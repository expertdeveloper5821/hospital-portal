import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Medicine from "@/models/Medicine";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await connectDB();
  const soon = new Date();
  soon.setDate(soon.getDate() + 30);

  const [summaryAgg, lowStock, expiringSoon] = await Promise.all([
    Medicine.aggregate([
      { $group: {
          _id:           null,
          total:         { $sum: 1 },
          stockValue:    { $sum: { $multiply: ["$stock", "$pricePerUnit"] } },
          lowCount:      { $sum: { $cond: [{ $lte: ["$stock", "$lowStockThreshold"] }, 1, 0] } },
          expiringCount: { $sum: { $cond: [{ $lte: ["$expiryDate", soon] }, 1, 0] } },
      }},
    ]),
    Medicine.find({ $expr: { $lte: ["$stock", "$lowStockThreshold"] } })
      .sort({ stock: 1 })
      .select("name genericName category stock unit lowStockThreshold pricePerUnit")
      .lean(),
    Medicine.find({ expiryDate: { $lte: soon } })
      .sort({ expiryDate: 1 })
      .select("name genericName category stock unit expiryDate")
      .lean(),
  ]);

  return NextResponse.json({
    summary:      summaryAgg[0] ?? { total: 0, stockValue: 0, lowCount: 0, expiringCount: 0 },
    lowStock,
    expiringSoon,
  });
}
