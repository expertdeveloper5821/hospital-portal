import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bed from "@/models/Bed";
import type { BedDTO } from "@/types";

const ALLOWED_ROLES = ["SUPER_ADMIN", "RECEPTIONIST", "NURSE"];

// ── GET /api/admin/beds ────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ALLOWED_ROLES.includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await connectDB();

    const ward = req.nextUrl.searchParams.get("ward") ?? "";
    const query: Record<string, unknown> = {};
    if (ward) query.ward = ward;

    const beds = await Bed.find(query)
      .sort({ ward: 1, bedNumber: 1 })
      .populate("patientId", "name email")
      .lean();

    const data: BedDTO[] = (beds as unknown as Array<Record<string, unknown>>).map((b) => {
      const p = b.patientId && typeof b.patientId === "object" ? b.patientId as Record<string, unknown> : null;
      return {
        _id:        String(b._id),
        ward:       b.ward as string,
        bedNumber:  b.bedNumber as string,
        status:     b.status as BedDTO["status"],
        patientId:  p ? String(p._id) : undefined,
        admittedAt: b.admittedAt instanceof Date ? (b.admittedAt as Date).toISOString() : undefined,
        patient:    p ? { _id: String(p._id), name: p.name as string, email: p.email as string } : undefined,
      };
    });

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// ── POST /api/admin/beds ───────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await connectDB();
    const { ward, bedNumber } = await req.json();

    if (!ward || !bedNumber?.trim()) {
      return NextResponse.json({ error: "ward and bedNumber are required" }, { status: 400 });
    }

    const exists = await Bed.findOne({ bedNumber: bedNumber.trim() });
    if (exists) {
      return NextResponse.json({ error: `Bed number "${bedNumber}" already exists` }, { status: 409 });
    }

    const bed = await Bed.create({ ward, bedNumber: bedNumber.trim(), status: "AVAILABLE" });
    return NextResponse.json({ _id: String(bed._id) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
