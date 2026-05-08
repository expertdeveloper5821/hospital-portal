import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";
import User from "@/models/User";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const departmentId = req.nextUrl.searchParams.get("departmentId");
  if (!departmentId) return NextResponse.json([]);

  await connectDB();

  try {
    const deptId  = new mongoose.Types.ObjectId(departmentId);
    const doctors = await Doctor.find({ departmentId: deptId })
      .select("userId specialization")
      .lean();

    if (!doctors.length) return NextResponse.json([]);

    const userIds = doctors.map((d) => d.userId);
    const users   = await User.find({ _id: { $in: userIds }, isActive: true })
      .select("name email")
      .lean();
    const byId    = Object.fromEntries(users.map((u) => [String(u._id), u]));

    return NextResponse.json(
      doctors
        .filter((d) => byId[String(d.userId)])
        .map((d) => ({
          _id:            String(d._id),
          userId:         String(d.userId),
          name:           byId[String(d.userId)].name,
          specialization: d.specialization,
        }))
    );
  } catch {
    return NextResponse.json([]);
  }
}
