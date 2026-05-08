import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import LabTest from "@/models/LabTest";
import mongoose from "mongoose";

const VALID_TRANSITIONS: Record<string, string> = {
  PENDING:    "PROCESSING",
  PROCESSING: "COMPLETED",
};

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let testId: mongoose.Types.ObjectId;
  try { testId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const { status } = await req.json();
  if (!status || !["PROCESSING","COMPLETED"].includes(status)) {
    return NextResponse.json({ error: "Invalid status. Must be PROCESSING or COMPLETED" }, { status: 400 });
  }

  const test = await LabTest.findById(testId);
  if (!test) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const expected = VALID_TRANSITIONS[test.status];
  if (expected !== status) {
    return NextResponse.json({ error: `Cannot transition from ${test.status} to ${status}` }, { status: 422 });
  }

  test.status = status as any;
  await test.save();

  return NextResponse.json({ _id: String(test._id), status: test.status });
}
