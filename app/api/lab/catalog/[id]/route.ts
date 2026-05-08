import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import LabCatalog from "@/models/LabCatalog";
import mongoose from "mongoose";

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
  let catId: mongoose.Types.ObjectId;
  try { catId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const { testName, description, parameters } = await req.json();
  const update: Record<string, unknown> = {};
  if (testName?.trim())          update.testName    = testName.trim();
  if (description !== undefined) update.description = description?.trim() || undefined;
  if (Array.isArray(parameters)) update.parameters  = parameters;

  const entry = await LabCatalog.findByIdAndUpdate(catId, { $set: update }, { new: true });
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    _id:         String(entry._id),
    testName:    entry.testName,
    description: entry.description ?? "",
    parameters:  entry.parameters,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { id } = await params;
  let catId: mongoose.Types.ObjectId;
  try { catId = new mongoose.Types.ObjectId(id); } catch {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const entry = await LabCatalog.findByIdAndDelete(catId);
  if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ success: true });
}
