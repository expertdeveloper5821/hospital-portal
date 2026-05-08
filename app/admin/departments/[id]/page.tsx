import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Department from "@/models/Department";
import Doctor from "@/models/Doctor";
import Appointment from "@/models/Appointment";
import DepartmentDetailClient from "@/components/admin/DepartmentDetailClient";

export default async function DepartmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  await connectDB();

  const now        = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  let deptId: mongoose.Types.ObjectId;
  try {
    deptId = new mongoose.Types.ObjectId(id);
  } catch {
    notFound();
  }

  const [rawDept, doctors, apptAgg] = await Promise.all([
    Department.findById(deptId).populate("headDoctorId", "name email").lean(),

    Doctor.aggregate([
      { $match: { departmentId: deptId } },
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
      {
        $lookup: {
          from: "appointments",
          let:  { docId: "$userId" },
          pipeline: [
            { $match: { $expr: { $and: [
              { $eq:  ["$doctorId", "$$docId"] },
              { $gte: ["$date", monthStart] },
              { $lt:  ["$date", monthEnd] },
            ]}}},
          ],
          as: "monthlyAppts",
        },
      },
      {
        $project: {
          specialization:      1,
          licenseNo:           1,
          consultationFee:     1,
          monthlyAppointments: { $size: "$monthlyAppts" },
          user:                { $arrayElemAt: ["$user", 0] },
        },
      },
      { $sort: { "user.name": 1 } },
    ]),

    Appointment.aggregate([
      { $match: { departmentId: deptId, date: { $gte: monthStart, $lt: monthEnd } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  if (!rawDept) notFound();

  const d  = rawDept as any;
  const hd = d.headDoctorId && typeof d.headDoctorId === "object" ? d.headDoctorId : null;

  return (
    <DepartmentDetailClient
      department={{
        _id:         String(d._id),
        name:        d.name,
        description: d.description,
        headDoctor:  hd ? { _id: String(hd._id), name: hd.name, email: hd.email } : null,
      }}
      doctors={(doctors as any[]).map((doc) => ({
        _id:                 String(doc._id),
        specialization:      doc.specialization,
        licenseNo:           doc.licenseNo,
        consultationFee:     doc.consultationFee,
        monthlyAppointments: doc.monthlyAppointments,
        user: doc.user
          ? { _id: String(doc.user._id), name: doc.user.name, email: doc.user.email }
          : null,
      }))}
      apptStats={Object.fromEntries((apptAgg as any[]).map((s) => [s._id, s.count]))}
    />
  );
}
