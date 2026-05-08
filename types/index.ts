import type { UserRoleType } from "@/models/User";

export type { UserRoleType };

// ── Re-export model enums so client code never imports from /models ────────────

export { UserRole, Shift } from "@/models/User";
export type { ShiftType } from "@/models/User";
export { AppointmentType, AppointmentStatus } from "@/models/Appointment";
export { BloodGroup, Gender } from "@/models/Patient";
export { BillStatus, PaymentMode } from "@/models/Bill";
export { Ward, BedStatus } from "@/models/Bed";
export { LabTestPriority, LabTestStatus, ResultFlag } from "@/models/LabTest";

// ── Session user shape (safe for client) ──────────────────────────────────────

export interface SessionUser {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: UserRoleType;
  image?: string;
}

// ── API response shapes ────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiError {
  error: string;
  details?: string;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalPatients: number;
  totalDoctors: number;
  todayAppointments: number;
  pendingAppointments: number;
  completedToday: number;
  recentPatients: PatientDTO[];
  upcomingAppointments: AppointmentDTO[];
}

// ── DTOs (serialisable plain-objects returned by API routes) ──────────────────

export interface PatientDTO {
  _id: string;
  userId: string;
  dob: string;
  gender: string;
  bloodGroup: string;
  address: { street: string; city: string; state: string; pincode: string };
  emergencyContact: { name: string; phone: string; relation: string };
  allergies: string[];
  chronicConditions: string[];
  createdAt: string;
  user?: { name: string; email: string };
}

export interface DoctorDTO {
  _id: string;
  userId: string;
  departmentId: string;
  specialization: string;
  licenseNo: string;
  consultationFee: number;
  bio?: string;
  availability: { day: string; slots: string[] }[];
  user?: { name: string; email: string; profilePhoto?: string };
  department?: { name: string };
}

export interface DepartmentDTO {
  _id: string;
  name: string;
  description?: string;
}

export interface DepartmentFullDTO extends DepartmentDTO {
  headDoctorId?: string;
  headDoctor?: { _id: string; name: string };
  doctorCount: number;
  appointmentCount: number;
}

export interface BedDTO {
  _id: string;
  ward: string;
  bedNumber: string;
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";
  patientId?: string;
  admittedAt?: string;
  patient?: { _id: string; name: string; email: string };
}

export interface BedWardStats {
  ward: string;
  total: number;
  available: number;
  occupied: number;
  maintenance: number;
}

export interface BedStats {
  total: number;
  available: number;
  occupied: number;
  maintenance: number;
  byWard: BedWardStats[];
}

export interface StaffDTO {
  _id: string;
  name: string;
  email: string;
  role: UserRoleType;
  isActive: boolean;
  profilePhoto?: string;
  phone?: string;
  shift?: string;
  section?: string;
  createdAt: string;
  doctorProfile?: {
    _id: string;
    departmentId: string;
    specialization: string;
    licenseNo: string;
    consultationFee: number;
    bio?: string;
    department?: { _id: string; name: string };
    availability: { day: string; slots: string[] }[];
  };
}

export interface AppointmentDTO {
  _id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  date: string;
  timeSlot: string;
  type: string;
  status: string;
  reason?: string;
  notes?: string;
  patient?: { name: string; email: string };
  doctor?: { name: string };
  department?: { name: string };
}
