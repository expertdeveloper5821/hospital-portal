import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Department from "@/models/Department";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const departments = await Department.find().sort({ name: 1 }).lean();

  return NextResponse.json(
    departments.map((d) => ({
      _id:         String(d._id),
      name:        d.name,
      description: d.description ?? null,
    }))
  );
}
