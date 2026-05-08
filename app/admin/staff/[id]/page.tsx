import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Doctor from "@/models/Doctor";
import Department from "@/models/Department";
import AuditLog from "@/models/AuditLog";
import StaffDetailClient from "@/components/admin/StaffDetailClient";
import type { StaffDTO, DepartmentDTO } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function StaffDetailPage({ params }: PageProps) {
  const { id } = await params;

  await connectDB();

  const [rawUser, rawDepts, rawLogs] = await Promise.all([
    User.findById(id).select("-password").lean(),
    Department.find().sort({ name: 1 }).select("name description").lean(),
    AuditLog.find({ userId: id }).sort({ createdAt: -1 }).limit(15).lean(),
  ]);

  if (!rawUser) notFound();

  const u = rawUser as any;

  let doctorProfile: StaffDTO["doctorProfile"] | undefined;
  if (u.role === "DOCTOR") {
    const dp = await Doctor.findOne({ userId: id })
      .populate("departmentId", "name")
      .lean() as any;
    if (dp) {
      doctorProfile = {
        _id:             String(dp._id),
        departmentId:    String(dp.departmentId?._id ?? dp.departmentId),
        specialization:  dp.specialization,
        licenseNo:       dp.licenseNo,
        consultationFee: dp.consultationFee,
        bio:             dp.bio,
        department:      dp.departmentId
          ? { _id: String(dp.departmentId._id), name: dp.departmentId.name }
          : undefined,
        availability: dp.availability ?? [],
      };
    }
  }

  const staff: StaffDTO = {
    _id:          String(u._id),
    name:         u.name,
    email:        u.email,
    role:         u.role,
    isActive:     u.isActive,
    profilePhoto: u.profilePhoto,
    phone:        u.phone,
    shift:        u.shift,
    section:      u.section,
    createdAt:    u.createdAt?.toISOString() ?? "",
    doctorProfile,
  };

  const departments: DepartmentDTO[] = (rawDepts as any[]).map((d) => ({
    _id: String(d._id), name: d.name, description: d.description,
  }));

  const auditLogs = (rawLogs as any[]).map((l) => ({
    _id:      String(l._id),
    action:   l.action,
    entity:   l.entity,
    entityId: l.entityId ? String(l.entityId) : undefined,
    ip:       l.ip,
    createdAt: l.createdAt?.toISOString() ?? "",
  }));

  return <StaffDetailClient staff={staff} departments={departments} auditLogs={auditLogs} />;
}
