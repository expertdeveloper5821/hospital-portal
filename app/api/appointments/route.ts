import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Appointment from "@/models/Appointment";

function generateAppointmentId(): string {
  return `APT${Date.now().toString().slice(-7)}`;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "10");
  const status = searchParams.get("status") ?? "";
  const doctorId = searchParams.get("doctor") ?? "";
  const date = searchParams.get("date") ?? "";

  await connectDB();

  const query: Record<string, unknown> = {};
  if (status) query.status = status;
  if (doctorId) query.doctor = doctorId;
  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  }

  const [data, total] = await Promise.all([
    Appointment.find(query)
      .populate("patient", "name patientId phone")
      .populate({ path: "doctor", populate: { path: "user", select: "name" } })
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Appointment.countDocuments(query),
  ]);

  return NextResponse.json({ data, total, page, limit, totalPages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    await connectDB();

    const appointment = await Appointment.create({
      ...body,
      appointmentId: generateAppointmentId(),
      createdBy: (session.user as { id: string }).id,
    });

    return NextResponse.json(appointment, { status: 201 });
  } catch (error) {
    console.error("[APPOINTMENTS POST]", error);
    return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 });
  }
}
