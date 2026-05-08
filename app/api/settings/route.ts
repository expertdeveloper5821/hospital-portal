import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Settings from "@/models/Settings";

export async function GET() {
  await connectDB();
  const settings = await Settings.findOne().lean();
  if (!settings) {
    return NextResponse.json({
      hospitalName: "City Hospital",
      tagline: "Caring for your health",
      address: "", phone: "", email: "", website: "", logo: null,
    });
  }
  return NextResponse.json(settings);
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { hospitalName, tagline, address, phone, email, website, logo } = body;

  await connectDB();

  const updated = await Settings.findOneAndUpdate(
    {},
    { hospitalName, tagline, address, phone, email, website, logo: logo ?? null },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return NextResponse.json(updated);
}
