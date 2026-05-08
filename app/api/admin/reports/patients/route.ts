import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Patient from "@/models/Patient";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await connectDB();
  const { searchParams } = new URL(req.url);
  const from = new Date(searchParams.get("from") ?? Date.now() - 30 * 86_400_000);
  const to   = new Date(searchParams.get("to")   ?? Date.now());
  to.setHours(23, 59, 59, 999);

  const now = new Date();

  const [byGender, byBloodGroup, byAge] = await Promise.all([
    Patient.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: "$gender", count: { $sum: 1 } } },
    ]),
    Patient.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $group: { _id: "$bloodGroup", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Patient.aggregate([
      { $match: { createdAt: { $gte: from, $lte: to } } },
      { $addFields: {
          ageYears: {
            $divide: [
              { $subtract: [now, "$dob"] },
              1000 * 60 * 60 * 24 * 365.25,
            ],
          },
      }},
      { $bucket: {
          groupBy: "$ageYears",
          boundaries: [0, 18, 30, 45, 60, 75, 200],
          default: "Unknown",
          output: { count: { $sum: 1 } },
      }},
    ]),
  ]);

  return NextResponse.json({ byGender, byBloodGroup, byAge });
}
