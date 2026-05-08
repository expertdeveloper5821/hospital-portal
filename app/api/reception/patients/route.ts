import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Patient from "@/models/Patient";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const body = await req.json();
  const {
    name, email, phone, dob, gender, bloodGroup,
    address, emergencyContact, allergies, chronicConditions,
  } = body;

  if (!name || !email || !phone || !dob || !gender || !bloodGroup) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (!address?.street || !address?.city || !address?.state || !address?.pincode) {
    return NextResponse.json({ error: "Complete address required" }, { status: 400 });
  }
  if (!emergencyContact?.name || !emergencyContact?.phone || !emergencyContact?.relation) {
    return NextResponse.json({ error: "Emergency contact required" }, { status: 400 });
  }

  const last4 = String(phone).replace(/\D/g, "").slice(-4).padStart(4, "0");
  const tempPassword = `Patient@${last4}`;
  const hashed = await bcrypt.hash(tempPassword, 10);

  const dbSession = await mongoose.startSession();
  try {
    dbSession.startTransaction();

    const [user] = await User.create(
      [{ name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(), password: hashed, role: "PATIENT" }],
      { session: dbSession }
    );

    await Patient.create(
      [{
        userId: user._id,
        dob: new Date(dob),
        gender,
        bloodGroup,
        address,
        emergencyContact,
        allergies:         allergies         ?? [],
        chronicConditions: chronicConditions ?? [],
      }],
      { session: dbSession }
    );

    await dbSession.commitTransaction();

    return NextResponse.json({
      _id:          String(user._id),
      name:         user.name,
      email:        user.email,
      phone:        user.phone,
      tempPassword,
    }, { status: 201 });
  } catch (err: any) {
    await dbSession.abortTransaction();
    if (err.code === 11000) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }
    throw err;
  } finally {
    dbSession.endSession();
  }
}
