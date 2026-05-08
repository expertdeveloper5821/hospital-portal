import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User, { UserRole } from "@/models/User";
import Department from "@/models/Department";
import Doctor from "@/models/Doctor";
import Patient from "@/models/Patient";
import Appointment from "@/models/Appointment";
import Prescription from "@/models/Prescription";
import LabTest from "@/models/LabTest";
import Bill from "@/models/Bill";

// ── Seed data ─────────────────────────────────────────────────────────────────

const STAFF = [
  { name: "Super Admin",       email: "superadmin@hospital.com",    password: "Admin@123",    role: UserRole.SUPER_ADMIN },
  { name: "Dr. Alex Chen",     email: "doctor@hospital.com",        password: "Doctor@123",   role: UserRole.DOCTOR },
  { name: "Dr. Priya Sharma",  email: "doctor2@hospital.com",       password: "Doctor@123",   role: UserRole.DOCTOR },
  { name: "Dr. James Wright",  email: "doctor3@hospital.com",       password: "Doctor@123",   role: UserRole.DOCTOR },
  { name: "Dr. Meera Patel",   email: "doctor4@hospital.com",       password: "Doctor@123",   role: UserRole.DOCTOR },
  { name: "Dr. Ravi Kumar",    email: "doctor5@hospital.com",       password: "Doctor@123",   role: UserRole.DOCTOR },
  { name: "Dr. Sarah Mills",   email: "doctor6@hospital.com",       password: "Doctor@123",   role: UserRole.DOCTOR },
  { name: "Sam Reeves",        email: "receptionist@hospital.com",  password: "Recept@123",   role: UserRole.RECEPTIONIST },
  { name: "Lab Tech Ray",      email: "lab@hospital.com",           password: "Lab@123",      role: UserRole.LAB_ASSISTANT },
  { name: "Chris Chem",        email: "chemist@hospital.com",       password: "Chem@123",     role: UserRole.CHEMIST },
  { name: "Nurse Morgan",      email: "nurse@hospital.com",         password: "Nurse@123",    role: UserRole.NURSE },
] as const;

const PATIENTS_DATA = [
  { name: "Pat Patient",   email: "patient@hospital.com",   password: "Patient@123", phone: "9876543210", dob: "1990-05-15", gender: "MALE",   bloodGroup: "O+" },
  { name: "Anita Roy",     email: "patient2@hospital.com",  password: "Patient@123", phone: "9876543211", dob: "1985-03-20", gender: "FEMALE", bloodGroup: "A+" },
  { name: "Suresh Gupta",  email: "patient3@hospital.com",  password: "Patient@123", phone: "9876543212", dob: "1978-11-08", gender: "MALE",   bloodGroup: "B+" },
  { name: "Lakshmi Devi",  email: "patient4@hospital.com",  password: "Patient@123", phone: "9876543213", dob: "1992-07-30", gender: "FEMALE", bloodGroup: "AB+" },
  { name: "Mohan Singh",   email: "patient5@hospital.com",  password: "Patient@123", phone: "9876543214", dob: "1965-01-12", gender: "MALE",   bloodGroup: "O-" },
] as const;

const DEPARTMENTS_DATA = [
  { name: "Cardiology",       description: "Heart and cardiovascular disease care" },
  { name: "Neurology",        description: "Brain, spine and nervous system disorders" },
  { name: "General Medicine", description: "Primary care and internal medicine" },
];

const AVAILABILITY = [
  { day: "Monday",    slots: ["09:00-09:30","09:30-10:00","10:00-10:30","10:30-11:00","14:00-14:30","14:30-15:00"] },
  { day: "Wednesday", slots: ["09:00-09:30","09:30-10:00","10:00-10:30","15:00-15:30","15:30-16:00"] },
  { day: "Friday",    slots: ["10:00-10:30","10:30-11:00","11:00-11:30","14:00-14:30"] },
];

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Seed endpoint is disabled in production" }, { status: 403 });
  }

  try {
    await connectDB();
  } catch (err) {
    return NextResponse.json({ error: "DB connection failed", detail: String(err) }, { status: 500 });
  }

  const log: Record<string, string> = {};

  try {
    // ── 1. Departments ────────────────────────────────────────────────────────
    for (const d of DEPARTMENTS_DATA) {
      const ex = await Department.findOne({ name: d.name });
      if (ex) { log[`dept:${d.name}`] = "skipped"; continue; }
      await Department.create(d);
      log[`dept:${d.name}`] = "created";
    }

    const [cardiology, neurology, general] = await Promise.all([
      Department.findOne({ name: "Cardiology" }),
      Department.findOne({ name: "Neurology" }),
      Department.findOne({ name: "General Medicine" }),
    ]);

    // ── 2. Staff ──────────────────────────────────────────────────────────────
    const staffMap: Record<string, typeof User.prototype> = {};
    for (const u of STAFF) {
      const ex = await User.findOne({ email: u.email });
      if (ex) { log[u.email] = "skipped"; staffMap[u.email] = ex; continue; }
      const hashed = await bcrypt.hash(u.password, 12);
      const created = await User.create({ name: u.name, email: u.email, password: hashed, role: u.role, isActive: true });
      staffMap[u.email] = created;
      log[u.email] = "created";
    }

    // ── 3. Doctor profiles ────────────────────────────────────────────────────
    const DOCTOR_PROFILES = [
      { email: "doctor@hospital.com",  deptId: cardiology?._id, spec: "Interventional Cardiology",  lic: "MED-CARD-001", fee: 800 },
      { email: "doctor2@hospital.com", deptId: cardiology?._id, spec: "Echocardiography",           lic: "MED-CARD-002", fee: 700 },
      { email: "doctor3@hospital.com", deptId: neurology?._id,  spec: "Stroke & Neurovascular",     lic: "MED-NEURO-001",fee: 900 },
      { email: "doctor4@hospital.com", deptId: neurology?._id,  spec: "Epilepsy & Movement Disorder",lic: "MED-NEURO-002",fee: 850 },
      { email: "doctor5@hospital.com", deptId: general?._id,    spec: "Internal Medicine",          lic: "MED-GEN-001",  fee: 500 },
      { email: "doctor6@hospital.com", deptId: general?._id,    spec: "Diabetology & Endocrinology",lic: "MED-GEN-002",  fee: 600 },
    ];

    for (const dp of DOCTOR_PROFILES) {
      const user = staffMap[dp.email];
      if (!user || !dp.deptId) continue;
      const ex = await Doctor.findOne({ userId: user._id });
      if (ex) { log[`doctor:${dp.email}`] = "skipped"; continue; }
      await Doctor.create({
        userId: user._id, departmentId: dp.deptId,
        specialization: dp.spec, licenseNo: dp.lic,
        consultationFee: dp.fee, availability: AVAILABILITY,
        bio: `Experienced specialist with 10+ years of clinical practice in ${dp.spec}.`,
      });
      log[`doctor:${dp.email}`] = "created";
    }

    // ── 4. Patients ───────────────────────────────────────────────────────────
    const patientUsers: typeof User.prototype[] = [];
    for (const p of PATIENTS_DATA) {
      const ex = await User.findOne({ email: p.email });
      if (ex) { log[p.email] = "skipped"; patientUsers.push(ex); continue; }
      const hashed = await bcrypt.hash(p.password, 12);
      const created = await User.create({ name: p.name, email: p.email, password: hashed, role: UserRole.PATIENT, isActive: true, phone: p.phone });
      patientUsers.push(created);
      log[p.email] = "created";
    }

    // Patient profiles
    for (let i = 0; i < PATIENTS_DATA.length; i++) {
      const u = patientUsers[i];
      if (!u) continue;
      const pd = PATIENTS_DATA[i];
      const ex = await Patient.findOne({ userId: u._id });
      if (ex) continue;
      await Patient.create({
        userId: u._id,
        dob: new Date(pd.dob),
        gender: pd.gender,
        bloodGroup: pd.bloodGroup,
        address: { street: "123 Main Street", city: "Mumbai", state: "Maharashtra", pincode: "400001" },
        emergencyContact: { name: "Emergency Contact", phone: "9999999999", relation: "Spouse" },
        allergies: i % 2 === 0 ? ["Penicillin"] : [],
        chronicConditions: i % 3 === 0 ? ["Hypertension"] : [],
      });
      log[`profile:${pd.email}`] = "created";
    }

    // ── 5. Appointments ───────────────────────────────────────────────────────
    const doctor1 = staffMap["doctor@hospital.com"];
    const doctor2 = staffMap["doctor3@hospital.com"];
    const doctor3 = staffMap["doctor5@hospital.com"];
    const p1 = patientUsers[0], p2 = patientUsers[1], p3 = patientUsers[2];
    const p4 = patientUsers[3], p5 = patientUsers[4];

    const existingAppts = await Appointment.countDocuments();
    if (existingAppts === 0 && doctor1 && doctor2 && doctor3 && p1 && p2 && p3 && p4 && p5 && cardiology && neurology && general) {
      const today    = new Date();
      const pastDate = (d: number) => { const dt = new Date(today); dt.setDate(dt.getDate() - d); dt.setHours(0,0,0,0); return dt; };
      const futDate  = (d: number) => { const dt = new Date(today); dt.setDate(dt.getDate() + d); dt.setHours(0,0,0,0); return dt; };

      const appts = await Appointment.insertMany([
        // Completed appointments
        { patientId: p1._id, doctorId: doctor1._id, departmentId: cardiology._id, date: pastDate(14), timeSlot: "09:00-09:30", type: "SCHEDULED", status: "COMPLETED", reason: "Chest pain evaluation" },
        { patientId: p2._id, doctorId: doctor2._id, departmentId: neurology._id,  date: pastDate(10), timeSlot: "10:00-10:30", type: "SCHEDULED", status: "COMPLETED", reason: "Severe headache and dizziness" },
        { patientId: p3._id, doctorId: doctor3._id, departmentId: general._id,    date: pastDate(7),  timeSlot: "09:30-10:00", type: "SCHEDULED", status: "COMPLETED", reason: "Annual health checkup" },
        { patientId: p4._id, doctorId: doctor1._id, departmentId: cardiology._id, date: pastDate(5),  timeSlot: "14:00-14:30", type: "SCHEDULED", status: "COMPLETED", reason: "Hypertension follow-up" },
        // Cancelled
        { patientId: p5._id, doctorId: doctor3._id, departmentId: general._id,    date: pastDate(3),  timeSlot: "10:30-11:00", type: "SCHEDULED", status: "CANCELLED", reason: "General fatigue" },
        // Confirmed upcoming
        { patientId: p1._id, doctorId: doctor1._id, departmentId: cardiology._id, date: futDate(2),   timeSlot: "09:00-09:30", type: "SCHEDULED", status: "CONFIRMED", reason: "ECG follow-up" },
        { patientId: p2._id, doctorId: doctor2._id, departmentId: neurology._id,  date: futDate(3),   timeSlot: "10:00-10:30", type: "SCHEDULED", status: "CONFIRMED", reason: "MRI review" },
        // Pending
        { patientId: p3._id, doctorId: doctor3._id, departmentId: general._id,    date: futDate(5),   timeSlot: "09:30-10:00", type: "SCHEDULED", status: "PENDING",   reason: "Blood sugar monitoring" },
        { patientId: p4._id, doctorId: doctor1._id, departmentId: cardiology._id, date: futDate(7),   timeSlot: "14:30-15:00", type: "SCHEDULED", status: "PENDING",   reason: "Cardiac stress test" },
        { patientId: p5._id, doctorId: doctor2._id, departmentId: neurology._id,  date: futDate(10),  timeSlot: "15:00-15:30", type: "SCHEDULED", status: "PENDING",   reason: "Migraine management" },
      ]);
      log["appointments"] = `created ${appts.length}`;

      // ── 6. Prescriptions (for completed appointments) ─────────────────────
      const completedAppts = appts.filter((a) => a.status === "COMPLETED");
      const existingRx = await Prescription.countDocuments();
      if (existingRx === 0) {
        const rxData = [
          {
            appointmentId: completedAppts[0]._id, doctorId: doctor1._id, patientId: p1._id,
            diagnosis: "Stable Angina Pectoris", icdCode: "I20.9",
            medicines: [
              { name: "Aspirin",    dosage: "75mg",   frequency: "Once daily",  duration: "30 days", instructions: "Take with food" },
              { name: "Metoprolol", dosage: "25mg",   frequency: "Twice daily", duration: "30 days", instructions: "Do not stop abruptly" },
              { name: "Atorvastatin", dosage: "20mg", frequency: "Once at night", duration: "30 days" },
            ],
            specialInstructions: "Avoid strenuous activity. Low-salt, low-fat diet. Follow-up in 2 weeks.",
            pharmacyStatus: "FULFILLED",
          },
          {
            appointmentId: completedAppts[1]._id, doctorId: doctor2._id, patientId: p2._id,
            diagnosis: "Tension-type Headache", icdCode: "G44.2",
            medicines: [
              { name: "Ibuprofen",      dosage: "400mg", frequency: "Three times daily", duration: "5 days", instructions: "Take after meals" },
              { name: "Amitriptyline",  dosage: "10mg",  frequency: "Once at bedtime",   duration: "30 days" },
            ],
            specialInstructions: "Stay hydrated. Reduce screen time. Adequate sleep.",
            pharmacyStatus: "FULFILLED",
          },
        ];
        const rxDocs = await Prescription.insertMany(rxData);
        log["prescriptions"] = `created ${rxDocs.length}`;
      }

      // ── 7. Lab Tests ──────────────────────────────────────────────────────
      const existingLabs = await LabTest.countDocuments();
      if (existingLabs === 0) {
        const labs = await LabTest.insertMany([
          {
            patientId: p1._id, doctorId: doctor1._id,
            appointmentId: completedAppts[0]._id,
            testName: "Lipid Profile", priority: "NORMAL", status: "COMPLETED",
            resultFlag: "ABNORMAL",
            resultValues: [
              { parameter: "Total Cholesterol", value: "238",  unit: "mg/dL", referenceRange: "<200" },
              { parameter: "LDL",               value: "156",  unit: "mg/dL", referenceRange: "<130" },
              { parameter: "HDL",               value: "42",   unit: "mg/dL", referenceRange: ">40" },
              { parameter: "Triglycerides",      value: "198", unit: "mg/dL", referenceRange: "<150" },
            ],
          },
          {
            patientId: p2._id, doctorId: doctor2._id,
            appointmentId: completedAppts[1]._id,
            testName: "Complete Blood Count", priority: "NORMAL", status: "COMPLETED",
            resultFlag: "NORMAL",
            resultValues: [
              { parameter: "Hemoglobin", value: "13.8", unit: "g/dL",  referenceRange: "12-17" },
              { parameter: "WBC",        value: "7200", unit: "/µL",   referenceRange: "4000-11000" },
              { parameter: "Platelets",  value: "2.8",  unit: "lakh/µL", referenceRange: "1.5-4.5" },
            ],
          },
          {
            patientId: p3._id, doctorId: doctor3._id,
            testName: "HbA1c (Glycated Hemoglobin)", priority: "NORMAL", status: "PENDING",
          },
        ]);
        log["labTests"] = `created ${labs.length}`;
      }

      // ── 8. Bills ──────────────────────────────────────────────────────────
      const existingBills = await Bill.countDocuments();
      if (existingBills === 0) {
        const bills = await Bill.insertMany([
          {
            patientId: p1._id, appointmentId: completedAppts[0]._id,
            lineItems: [
              { description: "Consultation Fee (Cardiology)", quantity: 1, unitPrice: 800, total: 800 },
              { description: "ECG",                           quantity: 1, unitPrice: 300, total: 300 },
            ],
            subtotal: 1100, discount: 0, tax: 0, totalAmount: 1100,
            status: "PAID", paymentMode: "CARD", paidAt: new Date(pastDate(14).setHours(11,0,0,0)),
          },
          {
            patientId: p2._id, appointmentId: completedAppts[1]._id,
            lineItems: [
              { description: "Consultation Fee (Neurology)", quantity: 1, unitPrice: 900, total: 900 },
              { description: "MRI Brain",                    quantity: 1, unitPrice: 3500, total: 3500 },
            ],
            subtotal: 4400, discount: 400, tax: 0, totalAmount: 4000,
            status: "PAID", paymentMode: "UPI", paymentRef: "UPI-2024-0012", paidAt: new Date(pastDate(10).setHours(12,0,0,0)),
          },
          {
            patientId: p3._id,
            lineItems: [
              { description: "Consultation Fee (General Medicine)", quantity: 1, unitPrice: 500, total: 500 },
              { description: "HbA1c Test",                          quantity: 1, unitPrice: 450, total: 450 },
            ],
            subtotal: 950, discount: 0, tax: 0, totalAmount: 950,
            status: "PENDING",
          },
        ]);
        log["bills"] = `created ${bills.length}`;
      }
    } else if (existingAppts > 0) {
      log["appointments"] = "skipped (already exist)";
    }

    const credentials = [
      ...STAFF.map((u) => ({ email: u.email, password: u.password, role: u.role })),
      ...PATIENTS_DATA.map((p) => ({ email: p.email, password: p.password, role: "PATIENT" })),
    ];

    return NextResponse.json({ message: "Seed complete", log, credentials });
  } catch (err) {
    return NextResponse.json({ error: "Seed failed", detail: String(err) }, { status: 500 });
  }
}
