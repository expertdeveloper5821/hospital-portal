import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";

function generateDoctorId(): string {
  return `DR${Date.now().toString().slice(-6)}`;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");
  const status = searchParams.get("status") ?? "";
  const department = searchParams.get("department") ?? "";

  await connectDB();

  const query: Record<string, unknown> = {};
  if (status) query.status = status;
  if (department) query.department = department;

  const [data, total] = await Promise.all([
    Doctor.find(query)
      .populate("user", "name email avatar")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Doctor.countDocuments(query),
  ]);

  return NextResponse.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    await connectDB();

    const doctor = await Doctor.create({ ...body, doctorId: generateDoctorId() });
    return NextResponse.json(doctor, { status: 201 });
  } catch (error) {
    console.error("[DOCTORS POST]", error);
    return NextResponse.json({ error: "Failed to create doctor" }, { status: 500 });
  }
}
