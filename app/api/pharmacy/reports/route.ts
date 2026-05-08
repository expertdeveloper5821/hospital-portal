import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import Medicine from "@/models/Medicine";
import User from "@/models/User";

export async function GET() {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const todayStart = new Date(); todayStart.setHours(0,0,0,0);
  const todayEnd   = new Date(); todayEnd.setHours(23,59,59,999);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);

  const [dispensedToday, monthlyFulfilled, medicines] = await Promise.all([
    Prescription.find({
      pharmacyStatus: "FULFILLED",
      dispensedAt: { $gte: todayStart, $lte: todayEnd },
    }).lean(),
    Prescription.find({
      pharmacyStatus: "FULFILLED",
      dispensedAt: { $gte: monthStart },
    }).lean(),
    Medicine.find().select("name category stock lowStockThreshold").lean(),
  ]);

  // Populate patients for today's log
  const patientIds = dispensedToday.map((p) => p.patientId);
  const patients   = await User.find({ _id: { $in: patientIds } }).select("name").lean();
  const patientMap = new Map(patients.map((u) => [String(u._id), u.name]));

  // Daily dispensing log
  const dispensingLog = dispensedToday.map((p) => ({
    prescriptionId: String(p._id),
    patientName:    patientMap.get(String(p.patientId)) ?? "Unknown",
    diagnosis:      p.diagnosis,
    medicineCount:  p.dispensedMedicines?.length ?? p.medicines.length,
    medicines:      p.dispensedMedicines ?? p.medicines.map((m) => m.name),
    dispensedAt:    p.dispensedAt,
  }));

  // Category-wise stock summary
  const categoryMap = new Map<string, { stock: number; count: number }>();
  for (const m of medicines) {
    const cat = m.category ?? "Other";
    const cur = categoryMap.get(cat) ?? { stock: 0, count: 0 };
    categoryMap.set(cat, { stock: cur.stock + m.stock, count: cur.count + 1 });
  }
  const stockByCategory = [...categoryMap.entries()].map(([category, { stock, count }]) => ({
    category, stock, count,
  })).sort((a, b) => b.stock - a.stock);

  // Top 10 dispensed medicines this month
  const medCount = new Map<string, number>();
  for (const rx of monthlyFulfilled) {
    for (const name of (rx.dispensedMedicines ?? rx.medicines.map((m) => m.name))) {
      medCount.set(name, (medCount.get(name) ?? 0) + 1);
    }
  }
  const topMedicines = [...medCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  return NextResponse.json({ dispensingLog, stockByCategory, topMedicines });
}
