import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";
import User from "@/models/User";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const userId = new mongoose.Types.ObjectId(session.user.userId);
  const search  = (req.nextUrl.searchParams.get("search") ?? "").trim();
  const page    = Math.max(1, parseInt(req.nextUrl.searchParams.get("page") ?? "1"));
  const limit   = Math.min(50, parseInt(req.nextUrl.searchParams.get("limit") ?? "30"));

  // If searching, pre-filter patientIds by User name / phone
  const baseMatch: Record<string, unknown> = { doctorId: userId };
  if (search) {
    const matchingUsers = await User.find({
      $or: [
        { name:  { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ],
    }).select("_id").lean();
    baseMatch.patientId = { $in: matchingUsers.map((u) => u._id) };
  }

  const patients = await Appointment.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id:        "$patientId",
        lastVisit:  { $max: "$date" },
        totalVisits: { $sum: 1 },
      },
    },
    { $sort: { lastVisit: -1 } },
    { $skip: (page - 1) * limit },
    { $limit: limit },
    { $lookup: { from: "users",    localField: "_id", foreignField: "_id",      as: "user"    } },
    { $lookup: { from: "patients", localField: "_id", foreignField: "userId",   as: "profile" } },
    {
      $project: {
        lastVisit:   1,
        totalVisits: 1,
        user:    { $arrayElemAt: ["$user",    0] },
        profile: { $arrayElemAt: ["$profile", 0] },
      },
    },
  ]);

  return NextResponse.json(
    patients.map((p) => ({
      _id:         String(p._id),
      name:        p.user?.name        ?? "Unknown",
      email:       p.user?.email       ?? "",
      phone:       p.user?.phone       ?? null,
      profilePhoto:p.user?.profilePhoto ?? null,
      dob:         p.profile?.dob      ?? null,
      bloodGroup:  p.profile?.bloodGroup ?? null,
      lastVisit:   p.lastVisit,
      totalVisits: p.totalVisits,
    }))
  );
}
