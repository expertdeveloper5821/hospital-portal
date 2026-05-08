import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";
import Department from "@/models/Department";
import User from "@/models/User";
import Feedback from "@/models/Feedback";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const departmentParam = req.nextUrl.searchParams.get("department");
  const filter: Record<string, unknown> = {};

  if (departmentParam) {
    let deptId: mongoose.Types.ObjectId | null = null;
    try { deptId = new mongoose.Types.ObjectId(departmentParam); } catch { /* invalid id */ }

    if (deptId) {
      filter.departmentId = deptId;
    } else {
      // Try matching by name
      const dept = await Department.findOne({
        name: new RegExp(`^${departmentParam}$`, "i"),
      }).select("_id").lean();
      if (dept) filter.departmentId = dept._id;
      else return NextResponse.json([]);
    }
  }

  const doctors = await Doctor.find(filter).lean();
  if (!doctors.length) return NextResponse.json([]);

  const userIds  = doctors.map((d) => d.userId);
  const users    = await User.find({ _id: { $in: userIds } })
    .select("name profilePhoto")
    .lean();
  const userMap  = new Map(users.map((u) => [String(u._id), u]));

  // Average ratings
  const ratings = await Feedback.aggregate([
    { $match: { doctorId: { $in: userIds } } },
    { $group: { _id: "$doctorId", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const ratingMap = new Map(
    ratings.map((r) => [String(r._id), { avg: r.avg as number, count: r.count as number }])
  );

  return NextResponse.json(
    doctors.map((d) => {
      const user   = userMap.get(String(d.userId));
      const rating = ratingMap.get(String(d.userId));
      return {
        _id:             String(d._id),
        userId:          String(d.userId),
        name:            user?.name ?? "Unknown",
        profilePhoto:    user?.profilePhoto ?? null,
        specialization:  d.specialization,
        bio:             d.bio ?? null,
        consultationFee: d.consultationFee,
        rating:          rating ? Math.round(rating.avg * 10) / 10 : null,
        ratingCount:     rating?.count ?? 0,
        departmentId:    String(d.departmentId),
      };
    })
  );
}
