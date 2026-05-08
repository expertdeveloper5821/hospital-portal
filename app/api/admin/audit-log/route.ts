import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import AuditLog from "@/models/AuditLog";
import User from "@/models/User";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await connectDB();

  const { searchParams } = req.nextUrl;
  const page       = Math.max(1, parseInt(searchParams.get("page")  ?? "1"));
  const limit      = 20;
  const userQuery  = searchParams.get("user")?.trim()   ?? "";
  const action     = searchParams.get("action")?.trim() ?? "";
  const entity     = searchParams.get("entity")?.trim() ?? "";
  const from       = searchParams.get("from")?.trim()   ?? "";
  const to         = searchParams.get("to")?.trim()     ?? "";

  // If filtering by user name, resolve to userIds first
  const filter: Record<string, unknown> = {};

  if (userQuery) {
    const matchedUsers = await User.find({
      name: { $regex: userQuery, $options: "i" },
    }).select("_id").lean();
    filter.userId = { $in: matchedUsers.map((u) => u._id) };
  }

  if (action) filter.action = action;
  if (entity) filter.entity = entity;

  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to)   { const d = new Date(to); d.setHours(23, 59, 59, 999); dateFilter.$lte = d; }
    filter.createdAt = dateFilter;
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "name email role")
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  // Get distinct actions and entities for filter dropdowns
  const [actions, entities] = await Promise.all([
    AuditLog.distinct("action"),
    AuditLog.distinct("entity"),
  ]);

  return NextResponse.json({
    logs: logs.map((l) => ({
      _id:      String(l._id),
      user:     l.userId
        ? { name: (l.userId as unknown as { name: string; email: string; role: string }).name, email: (l.userId as unknown as { name: string; email: string }).email, role: (l.userId as unknown as { role: string }).role }
        : null,
      action:   l.action,
      entity:   l.entity,
      entityId: l.entityId ? String(l.entityId) : null,
      details:  l.details ?? null,
      ip:       l.ip ?? null,
      createdAt: l.createdAt,
    })),
    total,
    page,
    totalPages: Math.ceil(total / limit),
    filters: { actions, entities },
  });
}
