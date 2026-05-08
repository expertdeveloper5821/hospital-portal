import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Patient from "@/models/Patient";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json([]);

  const regex = new RegExp(q, "i");

  const users = await User.find({
    role: "PATIENT",
    isActive: true,
    $or: [{ name: regex }, { email: regex }, { phone: regex }],
  })
    .select("name email phone profilePhoto")
    .limit(20)
    .lean();

  if (!users.length) return NextResponse.json([]);

  const userIds = users.map((u) => u._id);
  const profiles = await Patient.find({ userId: { $in: userIds } })
    .select("userId dob bloodGroup gender")
    .lean();

  const profileMap = new Map(profiles.map((p) => [String(p.userId), p]));

  return NextResponse.json(
    users.map((u) => {
      const p = profileMap.get(String(u._id));
      return {
        _id:          String(u._id),
        name:         u.name,
        email:        u.email,
        phone:        u.phone ?? null,
        profilePhoto: u.profilePhoto ?? null,
        dob:          p?.dob ?? null,
        bloodGroup:   p?.bloodGroup ?? null,
        gender:       p?.gender ?? null,
      };
    })
  );
}
