import { connectDB } from "@/lib/db";
import Department from "@/models/Department";
import StaffClient from "@/components/admin/StaffClient";
import type { DepartmentDTO } from "@/types";

export default async function StaffPage() {
  await connectDB();
  const rawDepts = await Department.find().sort({ name: 1 }).select("name description").lean();
  const departments: DepartmentDTO[] = (rawDepts as any[]).map((d) => ({
    _id: String(d._id),
    name: d.name,
    description: d.description,
  }));

  return <StaffClient departments={departments} />;
}
