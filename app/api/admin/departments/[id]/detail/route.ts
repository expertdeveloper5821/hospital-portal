import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Department from "@/models/Department";
import Doctor from "@/models/Doctor";
import Appointment from "@/models/Appointment";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    await connectDB();
    const { id } = await params;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [dept, doctors, apptStats] = await Promise.all([
      Department.findById(id)
        .populate("headDoctorId", "name email")
        .lean(),

      Doctor.aggregate([
        { $match: { departmentId: new mongoose.Types.ObjectId(id) } },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user",
          },
        },
        {
          $lookup: {
            from: "appointments",
            let: { docId: "$userId" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq:  ["$doctorId", "$$docId"] },
                      { $gte: ["$date", monthStart] },
                      { $lt:  ["$date", monthEnd] },
                    ],
                  },
                },
              },
            ],
            as: "monthlyAppts",
          },
        },
        {
          $project: {
            specialization:  1,
            licenseNo:       1,
            consultationFee: 1,
            monthlyAppointments: { $size: "$monthlyAppts" },
            user: { $arrayElemAt: ["$user", 0] },
          },
        },
        { $sort: { "user.name": 1 } },
      ]),

      Appointment.aggregate([
        {
          $match: {
            departmentId: new mongoose.Types.ObjectId(id),
            date: { $gte: monthStart, $lt: monthEnd },
          },
        },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    if (!dept) return NextResponse.json({ error: "Department not found" }, { status: 404 });

    const d = dept as any;
    const hd = d.headDoctorId && typeof d.headDoctorId === "object" ? d.headDoctorId : null;

    return NextResponse.json({
      department: {
        _id:         String(d._id),
        name:        d.name,
        description: d.description,
        headDoctor:  hd ? { _id: String(hd._id), name: hd.name, email: hd.email } : null,
      },
      doctors: (doctors as any[]).map((doc) => ({
        _id:                 String(doc._id),
        specialization:      doc.specialization,
        licenseNo:           doc.licenseNo,
        consultationFee:     doc.consultationFee,
        monthlyAppointments: doc.monthlyAppointments,
        user: doc.user
          ? { _id: String(doc.user._id), name: doc.user.name, email: doc.user.email }
          : null,
      })),
      apptStats: Object.fromEntries(
        (apptStats as any[]).map((s) => [s._id, s.count])
      ),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
