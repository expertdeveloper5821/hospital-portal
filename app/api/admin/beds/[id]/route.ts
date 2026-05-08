import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Bed from "@/models/Bed";

const ALLOWED_ROLES = ["SUPER_ADMIN", "RECEPTIONIST", "NURSE"];

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ALLOWED_ROLES.includes(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    await connectDB();
    const { id } = await params;
    const { status, patientId, admittedAt } = await req.json();

    const bed = await Bed.findById(id);
    if (!bed) return NextResponse.json({ error: "Bed not found" }, { status: 404 });

    if (status) bed.status = status;

    if (status === "OCCUPIED") {
      if (!patientId) return NextResponse.json({ error: "patientId required when marking OCCUPIED" }, { status: 400 });
      bed.patientId = patientId;
      bed.admittedAt = admittedAt ? new Date(admittedAt) : new Date();
    } else if (status === "AVAILABLE" || status === "MAINTENANCE") {
      bed.patientId  = null;
      bed.admittedAt = undefined;
    }

    await bed.save();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
