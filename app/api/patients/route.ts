import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Patient from "@/models/Patient";

function generatePatientId(): string {
  return `P${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 100).toString().padStart(2, "0")}`;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "10");
  const search = searchParams.get("search") ?? "";
  const status = searchParams.get("status") ?? "";

  await connectDB();

  const query: Record<string, unknown> = {};
  if (search) query.$text = { $search: search };
  if (status) query.status = status;

  const [data, total] = await Promise.all([
    Patient.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Patient.countDocuments(query),
  ]);

  return NextResponse.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    await connectDB();

    const patient = await Patient.create({
      ...body,
      patientId: generatePatientId(),
      registeredBy: (session.user as { id: string }).id,
    });

    return NextResponse.json(patient, { status: 201 });
  } catch (error) {
    console.error("[PATIENTS POST]", error);
    return NextResponse.json({ error: "Failed to create patient" }, { status: 500 });
  }
}
