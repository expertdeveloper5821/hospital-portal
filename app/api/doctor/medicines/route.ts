import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Medicine from "@/models/Medicine";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json([]);

  await connectDB();

  const medicines = await Medicine.find({
    name: { $regex: q.trim(), $options: "i" },
    stock: { $gt: 0 },
  })
    .select("name genericName category unit")
    .limit(10)
    .lean();

  return NextResponse.json(
    medicines.map((m) => ({
      _id:         String(m._id),
      name:        m.name,
      genericName: (m as any).genericName ?? null,
      category:    m.category,
      unit:        m.unit,
    }))
  );
}
