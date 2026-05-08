"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format, parseISO, isToday } from "date-fns";
import {
  Pill, Package, AlertCircle, AlertOctagon, PackageCheck,
  ShoppingCart, Loader2, RefreshCw, ArrowRight,
} from "lucide-react";

interface MedicineItem {
  _id: string; name: string; stock: number; lowStockThreshold: number;
  expiryDate: string; category: string; unit: string;
}

interface PrescriptionItem {
  _id: string; pharmacyStatus: string; dispensedAt: string | null;
  patient: { name: string }; medicines: { name: string }[];
}

export default function PharmacyDashboardClient() {
  const [medicines, setMedicines]       = useState<MedicineItem[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);
  const [loading, setLoading]           = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/pharmacy/medicines").then((r) => r.ok ? r.json() : []),
      fetch("/api/pharmacy/prescriptions").then((r) => r.ok ? r.json() : []),
    ]).then(([meds, rxs]) => {
      setMedicines(meds);
      setPrescriptions(rxs);
    }).finally(() => setLoading(false));
  }, []);

  const today = new Date();
  const soon  = new Date(); soon.setDate(soon.getDate() + 30);

  const pending       = prescriptions.filter((r) => r.pharmacyStatus === "PENDING").length;
  const lowStock      = medicines.filter((m) => m.stock > 0 && m.stock <= m.lowStockThreshold).length;
  const outOfStock    = medicines.filter((m) => m.stock === 0);
  const expiringSoon  = medicines.filter((m) => new Date(m.expiryDate) <= soon && new Date(m.expiryDate) > today);
  const dispensedToday = prescriptions.filter(
    (r) => r.pharmacyStatus === "FULFILLED" && r.dispensedAt && isToday(parseISO(r.dispensedAt))
  ).length;

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Pharmacy Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending Rx"       value={pending}       Icon={Pill}         color="blue"  href="/pharmacy/prescriptions" />
        <StatCard label="Low Stock"        value={lowStock}      Icon={Package}      color="amber" href="/pharmacy/inventory?lowStock=true" />
        <StatCard label="Expiring (30d)"   value={expiringSoon.length} Icon={AlertCircle} color="orange" href="/pharmacy/inventory?expiring=true" />
        <StatCard label="Dispensed Today"  value={dispensedToday} Icon={PackageCheck} color="green" href="/pharmacy/prescriptions?status=FULFILLED" />
      </div>

      {/* Alert banners */}
      {outOfStock.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800 text-sm">Out of Stock Alert</p>
              <p className="text-xs text-red-600 mt-1">
                {outOfStock.slice(0, 5).map((m) => m.name).join(", ")}
                {outOfStock.length > 5 ? ` and ${outOfStock.length - 5} more` : ""}
              </p>
            </div>
            <Link href="/pharmacy/inventory" className="ml-auto text-xs text-red-700 hover:underline shrink-0">
              View →
            </Link>
          </div>
        </div>
      )}

      {(lowStock > 0 || expiringSoon.length > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-amber-800">Attention Required</p>
              <ul className="text-xs text-amber-700 mt-1 space-y-0.5">
                {lowStock > 0      && <li>• {lowStock} medicine{lowStock !== 1 ? "s" : ""} running low on stock</li>}
                {expiringSoon.length > 0 && <li>• {expiringSoon.length} medicine{expiringSoon.length !== 1 ? "s" : ""} expiring within 30 days</li>}
              </ul>
            </div>
            <Link href="/pharmacy/inventory" className="ml-auto text-xs text-amber-700 hover:underline shrink-0">
              View →
            </Link>
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickLink href="/pharmacy/prescriptions" Icon={ShoppingCart} label="Prescription Queue" desc={`${pending} pending`} color="blue" />
        <QuickLink href="/pharmacy/inventory"     Icon={Package}      label="Inventory"         desc={`${medicines.length} medicines`} color="teal" />
        <QuickLink href="/pharmacy/reports"       Icon={PackageCheck} label="Reports"            desc="Daily & monthly" color="purple" />
      </div>

      {/* Expiring soon table */}
      {expiringSoon.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <h2 className="text-sm font-semibold text-gray-700">Expiring Soon</h2>
          </div>
          <ul className="divide-y divide-gray-50">
            {expiringSoon.slice(0, 5).map((m) => (
              <li key={m._id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{m.name}</p>
                  <p className="text-xs text-gray-400">{m.category}</p>
                </div>
                <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                  Exp {format(new Date(m.expiryDate), "dd MMM yyyy")}
                </span>
                <span className="text-xs text-gray-500">{m.stock} {m.unit}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const COLOR_MAP: Record<string, { bg: string; icon: string; border: string }> = {
  blue:   { bg: "bg-blue-50",   icon: "text-blue-500",   border: "border-blue-100" },
  amber:  { bg: "bg-amber-50",  icon: "text-amber-500",  border: "border-amber-100" },
  orange: { bg: "bg-orange-50", icon: "text-orange-500", border: "border-orange-100" },
  green:  { bg: "bg-green-50",  icon: "text-green-500",  border: "border-green-100" },
  teal:   { bg: "bg-teal-50",   icon: "text-teal-500",   border: "border-teal-100" },
  purple: { bg: "bg-purple-50", icon: "text-purple-500", border: "border-purple-100" },
};

function StatCard({ label, value, Icon, color, href }: { label: string; value: number; Icon: React.ComponentType<{ className?: string }>; color: string; href: string }) {
  const c = COLOR_MAP[color];
  return (
    <Link href={href} className="bg-white border border-gray-100 rounded-xl px-4 py-3.5 flex items-center gap-3 hover:shadow-sm transition-shadow">
      <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center shrink-0`}>
        <Icon className={`w-4 h-4 ${c.icon}`} />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-400">{label}</p>
      </div>
    </Link>
  );
}

function QuickLink({ href, Icon, label, desc, color }: { href: string; Icon: React.ComponentType<{ className?: string }>; label: string; desc: string; color: string }) {
  const c = COLOR_MAP[color];
  return (
    <Link href={href} className={`flex items-center gap-3 p-4 rounded-xl border ${c.border} ${c.bg} hover:brightness-95 transition-all`}>
      <Icon className={`w-5 h-5 ${c.icon}`} />
      <div className="flex-1">
        <p className={`text-sm font-semibold ${c.icon}`}>{label}</p>
        <p className="text-xs text-gray-500">{desc}</p>
      </div>
      <ArrowRight className={`w-4 h-4 ${c.icon} opacity-50`} />
    </Link>
  );
}
