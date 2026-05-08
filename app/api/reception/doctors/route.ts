import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";
import User from "@/models/User";
import Department from "@/models/Department";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const deptParam = req.nextUrl.searchParams.get("department");
  const filter: Record<string, unknown> = {};
  if (deptParam) {
    try { filter.departmentId = new mongoose.Types.ObjectId(deptParam); } catch { /* ignore */ }
  }

  const doctors = await Doctor.find(filter).lean();
  if (!doctors.length) return NextResponse.json([]);

  const userIds = doctors.map((d) => d.userId);
  const deptIds = [...new Set(doctors.map((d) => String(d.departmentId)))].map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  const [users, departments] = await Promise.all([
    User.find({ _id: { $in: userIds }, isActive: true }).select("name profilePhoto phone").lean(),
    Department.find({ _id: { $in: deptIds } }).select("name").lean(),
  ]);

  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const deptMap = new Map(departments.map((d) => [String(d._id), d]));

  return NextResponse.json(
    doctors
      .filter((d) => userMap.has(String(d.userId)))
      .map((d) => {
        const u = userMap.get(String(d.userId))!;
        const dept = deptMap.get(String(d.departmentId));
        return {
          _id:             String(d._id),
          userId:          String(d.userId),
          name:            u.name,
          profilePhoto:    u.profilePhoto ?? null,
          phone:           u.phone ?? null,
          specialization:  d.specialization,
          consultationFee: d.consultationFee,
          departmentId:    String(d.departmentId),
          departmentName:  dept?.name ?? "",
          availability:    d.availability,
        };
      })
  );
}
