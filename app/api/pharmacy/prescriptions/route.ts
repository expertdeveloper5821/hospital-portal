import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import Medicine from "@/models/Medicine";
import User from "@/models/User";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const statusParam = req.nextUrl.searchParams.get("status");
  const filter: Record<string, unknown> = {};
  if (statusParam && ["PENDING","PARTIAL","FULFILLED"].includes(statusParam)) {
    filter.pharmacyStatus = statusParam;
  }

  const prescriptions = await Prescription.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  if (!prescriptions.length) return NextResponse.json([]);

  const patientIds = prescriptions.map((p) => p.patientId);
  const doctorIds  = prescriptions.map((p) => p.doctorId);
  const allUserIds = [...new Set([...patientIds, ...doctorIds].map(String))];

  const users = await User.find({ _id: { $in: allUserIds } })
    .select("name phone")
    .lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  // Get stock info for all medicine names in these prescriptions
  const allMedNames = [...new Set(prescriptions.flatMap((p) => p.medicines.map((m) => m.name)))];
  const medicines   = await Medicine.find({
    name: { $in: allMedNames.map((n) => new RegExp(`^${n}$`, "i")) },
  })
    .select("name stock lowStockThreshold category")
    .lean();

  const medMap = new Map(medicines.map((m) => [m.name.toLowerCase(), m]));

  return NextResponse.json(
    prescriptions.map((p) => {
      const patient = userMap.get(String(p.patientId));
      const doctor  = userMap.get(String(p.doctorId));
      return {
        _id:                String(p._id),
        diagnosis:          p.diagnosis,
        icdCode:            p.icdCode ?? null,
        specialInstructions: p.specialInstructions ?? "",
        pharmacyStatus:     p.pharmacyStatus ?? "PENDING",
        dispensedMedicines: p.dispensedMedicines ?? [],
        dispensingNote:     p.dispensingNote ?? "",
        dispensedAt:        p.dispensedAt ?? null,
        createdAt:          p.createdAt,
        patient: { _id: String(p.patientId), name: patient?.name ?? "Unknown", phone: patient?.phone ?? null },
        doctor:  { name: doctor?.name ?? "Unknown" },
        medicines: p.medicines.map((m) => {
          const inv = medMap.get(m.name.toLowerCase());
          const stockStatus = !inv || inv.stock === 0
            ? "OUT_OF_STOCK"
            : inv.stock <= inv.lowStockThreshold
              ? "LOW"
              : "IN_STOCK";
          return {
            name:         m.name,
            dosage:       m.dosage,
            frequency:    m.frequency,
            duration:     m.duration,
            instructions: m.instructions ?? "",
            stockStatus,
            stock:        inv?.stock ?? 0,
            category:     inv?.category ?? null,
          };
        }),
      };
    })
  );
}
