import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Notification from "@/models/Notification";
import mongoose from "mongoose";

export async function PATCH() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  await Notification.updateMany(
    { userId: new mongoose.Types.ObjectId(session.user.userId), isRead: false },
    { isRead: true }
  );

  return NextResponse.json({ ok: true });
}
