import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import LabCatalog from "@/models/LabCatalog";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const catalog = await LabCatalog.find().sort({ testName: 1 }).lean();
  return NextResponse.json(
    catalog.map((c) => ({
      _id:         String(c._id),
      testName:    c.testName,
      description: c.description ?? "",
      parameters:  c.parameters,
      createdAt:   c.createdAt,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { testName, description, parameters } = await req.json();
  if (!testName?.trim()) {
    return NextResponse.json({ error: "testName is required" }, { status: 400 });
  }
  if (!Array.isArray(parameters) || parameters.length === 0) {
    return NextResponse.json({ error: "At least one parameter is required" }, { status: 400 });
  }

  try {
    const entry = await LabCatalog.create({
      testName:   testName.trim(),
      description: description?.trim() || undefined,
      parameters,
    });
    return NextResponse.json({ _id: String(entry._id), testName: entry.testName }, { status: 201 });
  } catch (err: any) {
    if (err.code === 11000) {
      return NextResponse.json({ error: "A test with this name already exists" }, { status: 409 });
    }
    throw err;
  }
}
