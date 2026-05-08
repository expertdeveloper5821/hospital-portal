import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Patient from "@/models/Patient";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid = new mongoose.Types.ObjectId(session.user.userId);

  const [user, patient] = await Promise.all([
    User.findById(pid).select("name email phone profilePhoto").lean(),
    Patient.findOne({ userId: pid }).lean(),
  ]);

  return NextResponse.json({
    name:         user?.name ?? "",
    email:        user?.email ?? "",
    phone:        user?.phone ?? "",
    profilePhoto: user?.profilePhoto ?? null,
    dob:          patient?.dob ?? null,
    gender:       patient?.gender ?? null,
    bloodGroup:   patient?.bloodGroup ?? null,
    address:      patient?.address ?? null,
    emergencyContact: patient?.emergencyContact ?? null,
    allergies:        patient?.allergies ?? [],
    chronicConditions: patient?.chronicConditions ?? [],
  });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const pid  = new mongoose.Types.ObjectId(session.user.userId);
  const body = await req.json();

  const {
    name, phone,
    dob, gender, bloodGroup,
    address, emergencyContact,
    allergies, chronicConditions,
    oldPassword, newPassword,
  } = body;

  // Update User fields
  const userUpdate: Record<string, unknown> = {};
  if (name?.trim())  userUpdate.name  = name.trim();
  if (phone?.trim()) userUpdate.phone = phone.trim();

  // Handle password change
  if (oldPassword && newPassword) {
    const userWithPw = await User.findById(pid).select("+password").lean();
    if (!userWithPw) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const matches = await bcrypt.compare(oldPassword, userWithPw.password);
    if (!matches) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
    }
    userUpdate.password = await bcrypt.hash(newPassword, 10);
  }

  // Build Patient update
  const patientUpdate: Record<string, unknown> = {};
  if (dob)        patientUpdate.dob        = new Date(dob);
  if (gender)     patientUpdate.gender     = gender;
  if (bloodGroup) patientUpdate.bloodGroup = bloodGroup;
  if (address)    patientUpdate.address    = address;
  if (emergencyContact) patientUpdate.emergencyContact = emergencyContact;
  if (Array.isArray(allergies))         patientUpdate.allergies         = allergies;
  if (Array.isArray(chronicConditions)) patientUpdate.chronicConditions = chronicConditions;

  await Promise.all([
    Object.keys(userUpdate).length
      ? User.findByIdAndUpdate(pid, userUpdate)
      : Promise.resolve(),
    Object.keys(patientUpdate).length
      ? Patient.findOneAndUpdate(
          { userId: pid },
          { $set: patientUpdate },
          { upsert: true }
        )
      : Promise.resolve(),
  ]);

  return NextResponse.json({ success: true });
}
