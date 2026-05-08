import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Department from "@/models/Department";
import type { DepartmentFullDTO } from "@/types";

// ── GET /api/admin/departments ─────────────────────────────────────────────────

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await connectDB();

    const rows = await Department.aggregate([
      { $lookup: { from: "doctors",       localField: "_id", foreignField: "departmentId", as: "doctors" } },
      { $lookup: { from: "appointments",  localField: "_id", foreignField: "departmentId", as: "appointments" } },
      { $lookup: { from: "users",         localField: "headDoctorId", foreignField: "_id", as: "hd" } },
      {
        $project: {
          name: 1, description: 1, headDoctorId: 1,
          doctorCount:      { $size: "$doctors" },
          appointmentCount: { $size: "$appointments" },
          headDoctor: {
            $cond: [
              { $gt: [{ $size: "$hd" }, 0] },
              { _id: { $arrayElemAt: ["$hd._id", 0] }, name: { $arrayElemAt: ["$hd.name", 0] } },
              null,
            ],
          },
        },
      },
      { $sort: { name: 1 } },
    ]);

    const data: DepartmentFullDTO[] = (rows as Array<Record<string, unknown>>).map((d) => ({
      _id:              String(d._id),
      name:             d.name as string,
      description:      d.description as string,
      headDoctorId:     d.headDoctorId ? String(d.headDoctorId) : undefined,
      headDoctor:       d.headDoctor ? { _id: String((d.headDoctor as Record<string,unknown>)._id), name: (d.headDoctor as Record<string,unknown>).name as string } : undefined,
      doctorCount:      d.doctorCount as number,
      appointmentCount: d.appointmentCount as number,
    }));

    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// ── POST /api/admin/departments ────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    await connectDB();
    const { name, description, headDoctorId } = await req.json();

    if (!name?.trim()) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }

    const exists = await Department.findOne({ name: name.trim() });
    if (exists) {
      return NextResponse.json({ error: "Department name already exists" }, { status: 409 });
    }

    const dept = await Department.create({
      name: name.trim(),
      description: description?.trim() || undefined,
      headDoctorId: headDoctorId || undefined,
    });

    return NextResponse.json({ _id: String(dept._id) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
