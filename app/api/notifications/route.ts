import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Notification from "@/models/Notification";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const userId = new mongoose.Types.ObjectId(session.user.userId);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return NextResponse.json({
    notifications: notifications.map((n) => ({
      _id:       String(n._id),
      type:      n.type,
      message:   n.message,
      isRead:    n.isRead,
      link:      n.link ?? null,
      createdAt: n.createdAt,
    })),
    unreadCount,
  });
}
