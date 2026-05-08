import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Department from "@/models/Department";
import Doctor from "@/models/Doctor";

type Ctx = { params: Promise<{ id: string }> };

// ── PATCH /api/admin/departments/[id] ─────────────────────────────────────────

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const { id } = await params;
    const { name, description, headDoctorId } = await req.json();

    const dept = await Department.findById(id);
    if (!dept) return NextResponse.json({ error: "Department not found" }, { status: 404 });

    if (name && name.trim() !== dept.name) {
      const dup = await Department.findOne({ name: name.trim(), _id: { $ne: id } });
      if (dup) return NextResponse.json({ error: "Department name already exists" }, { status: 409 });
      dept.name = name.trim();
    }
    if (description !== undefined) dept.description = description?.trim() || undefined;
    if (headDoctorId !== undefined) dept.headDoctorId = headDoctorId || undefined;

    await dept.save();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// ── DELETE /api/admin/departments/[id] ────────────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const { id } = await params;

    const doctorCount = await Doctor.countDocuments({ departmentId: id });
    if (doctorCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete: ${doctorCount} doctor${doctorCount > 1 ? "s are" : " is"} assigned to this department` },
        { status: 400 }
      );
    }

    const dept = await Department.findByIdAndDelete(id);
    if (!dept) return NextResponse.json({ error: "Department not found" }, { status: 404 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
