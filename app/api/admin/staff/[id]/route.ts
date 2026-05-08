import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Doctor from "@/models/Doctor";

// ── PATCH /api/admin/staff/[id] ────────────────────────────────────────────────

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const { name, phone, shift, section, doctorProfile } = body;

    const user = await User.findById(id);
    if (!user) return NextResponse.json({ error: "Staff not found" }, { status: 404 });

    if (name)    user.name    = name;
    if (phone !== undefined) user.phone = phone || undefined;
    if (shift !== undefined) user.shift = shift || undefined;
    if (section !== undefined) user.section = section || undefined;
    await user.save();

    if (user.role === "DOCTOR" && doctorProfile) {
      await Doctor.findOneAndUpdate(
        { userId: id },
        {
          ...(doctorProfile.departmentId    && { departmentId:    doctorProfile.departmentId }),
          ...(doctorProfile.specialization  && { specialization:  doctorProfile.specialization }),
          ...(doctorProfile.licenseNo       && { licenseNo:       doctorProfile.licenseNo }),
          ...(doctorProfile.consultationFee !== undefined && { consultationFee: Number(doctorProfile.consultationFee) }),
          ...(doctorProfile.bio   !== undefined && { bio:          doctorProfile.bio }),
          ...(doctorProfile.availability    && { availability:    doctorProfile.availability }),
        },
        { new: true, upsert: true }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

// ── DELETE /api/admin/staff/[id] (soft delete) ────────────────────────────────

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const { id } = await params;
    const user = await User.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!user) return NextResponse.json({ error: "Staff not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
