import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await connectDB();
  const { searchParams } = new URL(req.url);
  const from = new Date(searchParams.get("from") ?? Date.now() - 30 * 86_400_000);
  const to   = new Date(searchParams.get("to")   ?? Date.now());
  to.setHours(23, 59, 59, 999);

  const [byStatus, byDept, byDoctor] = await Promise.all([
    Appointment.aggregate([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Appointment.aggregate([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: "$departmentId", count: { $sum: 1 } } },
      { $lookup: { from: "departments", localField: "_id", foreignField: "_id", as: "dept" } },
      { $project: { count: 1, name: { $arrayElemAt: ["$dept.name", 0] } } },
      { $sort: { count: -1 } },
    ]),
    Appointment.aggregate([
      { $match: { date: { $gte: from, $lte: to } } },
      { $group: { _id: "$doctorId", count: { $sum: 1 } } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $project: { count: 1, name: { $arrayElemAt: ["$user.name", 0] } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  return NextResponse.json({ byStatus, byDept, byDoctor });
}
