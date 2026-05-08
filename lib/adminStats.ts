import { connectDB } from "@/lib/db";
import Doctor from "@/models/Doctor";
import Patient from "@/models/Patient";
import Appointment from "@/models/Appointment";
import LabTest from "@/models/LabTest";
import Bed from "@/models/Bed";
import Bill from "@/models/Bill";
import type { AppointmentDTO } from "@/types";

export interface DeptAppointment {
  name: string;
  count: number;
}

export interface BedOccupancy {
  ward: string;
  available: number;
  occupied: number;
  maintenance: number;
}

export interface AdminStats {
  totalDoctors: number;
  totalPatients: number;
  todayAppointments: number;
  pendingLabTests: number;
  bedsOccupied: number;
  monthlyRevenue: number;
  recentAppointments: AppointmentDTO[];
  deptAppointments: DeptAppointment[];
  bedOccupancy: BedOccupancy[];
}

export async function fetchAdminStats(): Promise<AdminStats> {
  await connectDB();

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 86_400_000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalDoctors,
    totalPatients,
    todayAppointments,
    pendingLabTests,
    bedsOccupied,
    revenueResult,
    rawAppointments,
    deptAgg,
    bedAgg,
  ] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
    Appointment.countDocuments({ date: { $gte: todayStart, $lt: todayEnd } }),
    LabTest.countDocuments({ status: "PENDING" }),
    Bed.countDocuments({ status: "OCCUPIED" }),
    Bill.aggregate([
      { $match: { status: "PAID", paidAt: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]),
    Appointment.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("patientId", "name email")
      .populate("doctorId", "name")
      .populate("departmentId", "name")
      .lean(),
    Appointment.aggregate([
      { $group: { _id: "$departmentId", count: { $sum: 1 } } },
      {
        $lookup: {
          from: "departments",
          localField: "_id",
          foreignField: "_id",
          as: "dept",
        },
      },
      { $unwind: { path: "$dept", preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ["$dept.name", "Unknown"] }, count: 1 } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Bed.aggregate([
      {
        $group: {
          _id: "$ward",
          available: { $sum: { $cond: [{ $eq: ["$status", "AVAILABLE"] }, 1, 0] } },
          occupied: { $sum: { $cond: [{ $eq: ["$status", "OCCUPIED"] }, 1, 0] } },
          maintenance: { $sum: { $cond: [{ $eq: ["$status", "MAINTENANCE"] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const recentAppointments: AppointmentDTO[] = (rawAppointments as any[]).map((a) => {
    const patient = a.patientId && typeof a.patientId === "object" ? a.patientId : null;
    const doctor  = a.doctorId  && typeof a.doctorId  === "object" ? a.doctorId  : null;
    const dept    = a.departmentId && typeof a.departmentId === "object" ? a.departmentId : null;
    return {
      _id: String(a._id),
      patientId:    String(patient?._id ?? a.patientId),
      doctorId:     String(doctor?._id  ?? a.doctorId),
      departmentId: String(dept?._id    ?? a.departmentId),
      date:     a.date instanceof Date ? a.date.toISOString() : String(a.date),
      timeSlot: a.timeSlot,
      type:     a.type,
      status:   a.status,
      reason:   a.reason,
      patient:  patient ? { name: patient.name, email: patient.email } : undefined,
      doctor:   doctor  ? { name: doctor.name }                        : undefined,
      department: dept  ? { name: dept.name }                          : undefined,
    };
  });

  return {
    totalDoctors,
    totalPatients,
    todayAppointments,
    pendingLabTests,
    bedsOccupied,
    monthlyRevenue: revenueResult[0]?.total ?? 0,
    recentAppointments,
    deptAppointments: (deptAgg as any[]).map((d) => ({ name: d.name, count: d.count })),
    bedOccupancy: (bedAgg as any[]).map((b) => ({
      ward: b._id,
      available: b.available,
      occupied: b.occupied,
      maintenance: b.maintenance,
    })),
  };
}
