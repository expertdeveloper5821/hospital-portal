import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Medicine from "@/models/Medicine";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const { searchParams } = req.nextUrl;
  const search    = searchParams.get("search");
  const lowStock  = searchParams.get("lowStock") === "true";
  const expiring  = searchParams.get("expiring") === "true";
  const category  = searchParams.get("category");

  const filter: Record<string, unknown> = {};

  if (search) {
    const regex = new RegExp(search, "i");
    filter.$or = [{ name: regex }, { genericName: regex }, { category: regex }];
  }

  if (lowStock) {
    filter.$expr = { $lte: ["$stock", "$lowStockThreshold"] };
  }

  if (expiring) {
    const soon = new Date();
    soon.setDate(soon.getDate() + 30);
    filter.expiryDate = { $lte: soon };
  }

  if (category) {
    filter.category = new RegExp(`^${category}$`, "i");
  }

  const meds = await Medicine.find(filter).sort({ name: 1 }).lean();

  return NextResponse.json(
    meds.map((m) => ({
      _id:               String(m._id),
      name:              m.name,
      genericName:       m.genericName ?? null,
      category:          m.category,
      manufacturer:      m.manufacturer ?? null,
      stock:             m.stock,
      unit:              m.unit,
      pricePerUnit:      m.pricePerUnit,
      expiryDate:        m.expiryDate,
      lowStockThreshold: m.lowStockThreshold,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const body = await req.json();
  const { name, genericName, category, manufacturer, stock, unit, pricePerUnit, expiryDate, lowStockThreshold } = body;

  if (!name?.trim() || !category?.trim() || !unit?.trim() || !expiryDate) {
    return NextResponse.json({ error: "name, category, unit and expiryDate are required" }, { status: 400 });
  }

  const med = await Medicine.create({
    name:              name.trim(),
    genericName:       genericName?.trim() || undefined,
    category:          category.trim(),
    manufacturer:      manufacturer?.trim() || undefined,
    stock:             Number(stock) || 0,
    unit:              unit.trim(),
    pricePerUnit:      Number(pricePerUnit) || 0,
    expiryDate:        new Date(expiryDate),
    lowStockThreshold: Number(lowStockThreshold) || 10,
  });

  return NextResponse.json({ _id: String(med._id), name: med.name }, { status: 201 });
}
