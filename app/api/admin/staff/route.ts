import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import User from "@/models/User";
import Doctor from "@/models/Doctor";
import type { StaffDTO } from "@/types";
import { auth } from "@/lib/auth";

// ── GET /api/admin/staff ───────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = req.nextUrl;
    const role       = searchParams.get("role")       ?? "";
    const department = searchParams.get("department") ?? "";
    const search     = searchParams.get("search")     ?? "";
    const page       = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const limit      = Math.min(50, parseInt(searchParams.get("limit") ?? "20"));

    // Build User query
    const query: Record<string, unknown> = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name:  { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Department filter: resolve to a set of userIds via Doctor collection
    if (department) {
      const doctorsInDept = await Doctor.find({ departmentId: department }).select("userId").lean();
      const userIds = (doctorsInDept as any[]).map((d) => d.userId);
      if (userIds.length === 0) {
        return NextResponse.json({ data: [], total: 0, page, limit, totalPages: 0 });
      }
      query._id = { $in: userIds };
    }

    const skip = (page - 1) * limit;
    const [rawUsers, total] = await Promise.all([
      User.find(query)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);

    // Fetch doctor profiles for any DOCTOR users in the result
    const doctorUserIds = (rawUsers as any[])
      .filter((u) => u.role === "DOCTOR")
      .map((u) => u._id);

    const doctorProfiles =
      doctorUserIds.length > 0
        ? await Doctor.find({ userId: { $in: doctorUserIds } })
            .populate("departmentId", "name")
            .lean()
        : [];

    const doctorMap = new Map(
      (doctorProfiles as any[]).map((d) => [String(d.userId), d])
    );

    const data: StaffDTO[] = (rawUsers as any[]).map((u) => {
      const dp = doctorMap.get(String(u._id));
      return {
        _id:          String(u._id),
        name:         u.name,
        email:        u.email,
        role:         u.role,
        isActive:     u.isActive,
        profilePhoto: u.profilePhoto,
        phone:        u.phone,
        shift:        u.shift,
        section:      u.section,
        createdAt:    u.createdAt?.toISOString() ?? "",
        doctorProfile: dp
          ? {
              _id:             String(dp._id),
              departmentId:    String(dp.departmentId?._id ?? dp.departmentId),
              specialization:  dp.specialization,
              licenseNo:       dp.licenseNo,
              consultationFee: dp.consultationFee,
              bio:             dp.bio,
              department:      dp.departmentId
                ? { _id: String(dp.departmentId._id), name: dp.departmentId.name }
                : undefined,
              availability: dp.availability ?? [],
            }
          : undefined,
      };
    });

    return NextResponse.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// ── POST /api/admin/staff ──────────────────────────────────────────────────────

export async function POST(req: Request) {
  const adminSession = await auth();

  try {
    await connectDB();

    const body = await req.json();
    const { name, email, password, role, phone, shift, section, doctorProfile } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: "name, email, password and role are required" }, { status: 400 });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);

    if (role === "DOCTOR") {
      if (!doctorProfile?.departmentId || !doctorProfile?.specialization || !doctorProfile?.licenseNo) {
        return NextResponse.json(
          { error: "departmentId, specialization and licenseNo are required for DOCTOR role" },
          { status: 400 }
        );
      }

      const session = await mongoose.startSession();
      session.startTransaction();
      try {
        const [user] = await User.create(
          [{ name, email: email.toLowerCase().trim(), password: hashed, role, isActive: true, phone }],
          { session }
        );
        await Doctor.create(
          [{
            userId:          user._id,
            departmentId:    doctorProfile.departmentId,
            specialization:  doctorProfile.specialization,
            licenseNo:       doctorProfile.licenseNo,
            consultationFee: Number(doctorProfile.consultationFee) || 0,
            bio:             doctorProfile.bio ?? "",
            availability:    doctorProfile.availability ?? [],
          }],
          { session }
        );
        await session.commitTransaction();
        if (adminSession?.user?.userId) {
          await logAudit(adminSession.user.userId, "USER_CREATED", "User", String(user._id), { name, email, role });
        }
        return NextResponse.json({ _id: String(user._id) }, { status: 201 });
      } catch (err) {
        await session.abortTransaction();
        throw err;
      } finally {
        session.endSession();
      }
    }

    const user = await User.create({
      name,
      email: email.toLowerCase().trim(),
      password: hashed,
      role,
      isActive: true,
      phone,
      ...(shift   ? { shift }   : {}),
      ...(section ? { section } : {}),
    });

    if (adminSession?.user?.userId) {
      await logAudit(adminSession.user.userId, "USER_CREATED", "User", String(user._id), { name, email, role });
    }
    return NextResponse.json({ _id: String(user._id) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
