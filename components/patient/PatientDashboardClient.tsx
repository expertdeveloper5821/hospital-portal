"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import {
  CalendarPlus, FileText, Pill, Receipt, Loader2,
  Calendar, Clock, AlertCircle, CheckCircle, FlaskConical,
  X, ChevronRight, Heart,
} from "lucide-react";

interface Appointment {
  _id: string; date: string; timeSlot: string; status: string;
  reason: string; doctorName: string; departmentName: string;
}

interface PrescriptionMed { name: string; dosage: string; frequency: string; }
interface Prescription {
  _id: string; diagnosis: string; doctorName: string;
  medicines: PrescriptionMed[]; pharmacyStatus: string; createdAt: string;
}

interface LabResult {
  _id: string; testName: string; status: string;
  resultFlag: string | null; priority: string; createdAt: string;
}

interface UnpaidBill { _id: string; totalAmount: number; }

interface DashboardData {
  upcomingAppointments: Appointment[];
  activePrescriptions:  Prescription[];
  recentLabs:           LabResult[];
  unpaidBills:          UnpaidBill[];
  totalOutstanding:     number;
}

const FLAG_STYLE: Record<string, string> = {
  NORMAL:   "bg-green-100 text-green-700",
  ABNORMAL: "bg-amber-100 text-amber-700",
  CRITICAL: "bg-red-100 text-red-700",
};

export default function PatientDashboardClient({ patientName }: { patientName: string }) {
  const [data, setData]     = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/patient/dashboard")
      .then((r) => r.ok ? r.json() : null)
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  async function cancelAppointment(id: string) {
    setCancelling(id);
    const res = await fetch(`/api/patient/appointments/${id}/cancel`, { method: "PATCH" });
    if (res.ok) {
      setData((prev) => prev ? {
        ...prev,
        upcomingAppointments: prev.upcomingAppointments.filter((a) => a._id !== id),
      } : null);
    } else {
      const d = await res.json();
      alert(d.error ?? "Cannot cancel");
    }
    setCancelling(null);
  }

  const QUICK_ACTIONS = [
    { href: "/patient/book",    Icon: CalendarPlus, label: "Book Appointment", color: "blue" },
    { href: "/patient/records", Icon: FileText,     label: "My Records",       color: "purple" },
    { href: "/patient/records", Icon: Pill,         label: "My Medicines",     color: "green" },
    { href: "/patient/bills",   Icon: Receipt,      label: "My Bills",         color: "amber" },
  ];

  const COLOR: Record<string, string> = {
    blue:   "bg-blue-50 text-blue-600 border-blue-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    green:  "bg-green-50 text-green-600 border-green-100",
    amber:  "bg-amber-50 text-amber-600 border-amber-100",
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3">
          <Heart className="w-6 h-6 opacity-80" />
          <div>
            <p className="text-lg font-bold">Hello {patientName}, how are you feeling today?</p>
            <p className="text-blue-200 text-sm mt-0.5">Your health summary is ready below.</p>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {QUICK_ACTIONS.map(({ href, Icon, label, color }) => (
          <Link
            key={label}
            href={href}
            className={`flex items-center gap-3 p-4 rounded-xl border bg-white hover:shadow-sm transition-shadow`}
          >
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${COLOR[color]}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-sm font-semibold text-gray-700 leading-tight">{label}</p>
            <ChevronRight className="w-4 h-4 text-gray-300 ml-auto shrink-0" />
          </Link>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
      ) : !data ? (
        <p className="text-center text-sm text-gray-400 py-8">Failed to load data</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upcoming Appointments */}
          <Widget
            title="Upcoming Appointments"
            Icon={Calendar}
            color="blue"
            emptyMsg="No upcoming appointments"
            action={{ href: "/patient/book", label: "Book Now" }}
          >
            {data.upcomingAppointments.map((a) => (
              <div key={a._id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 border-b last:border-0 border-gray-50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">Dr. {a.doctorName}</p>
                  <p className="text-xs text-gray-500">{a.departmentName}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3" />
                    {format(parseISO(a.date), "dd MMM yyyy")} · {a.timeSlot}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    a.status === "CONFIRMED" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                  }`}>{a.status}</span>
                  <button
                    onClick={() => cancelAppointment(a._id)}
                    disabled={cancelling === a._id}
                    className="p-1 text-gray-300 hover:text-red-500 transition-colors"
                    title="Cancel appointment"
                  >
                    {cancelling === a._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </Widget>

          {/* Active Prescriptions */}
          <Widget
            title="Active Prescriptions"
            Icon={Pill}
            color="green"
            emptyMsg="No active prescriptions"
            action={{ href: "/patient/records", label: "View All" }}
          >
            {data.activePrescriptions.map((p) => (
              <div key={p._id} className="py-3 first:pt-0 last:pb-0 border-b last:border-0 border-gray-50">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-900 truncate">{p.diagnosis}</p>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full shrink-0 ${
                    p.pharmacyStatus === "FULFILLED" ? "bg-green-100 text-green-700" :
                    p.pharmacyStatus === "PARTIAL"   ? "bg-amber-100 text-amber-700" :
                                                       "bg-gray-100 text-gray-500"
                  }`}>{p.pharmacyStatus}</span>
                </div>
                <p className="text-xs text-gray-400 mb-1">Dr. {p.doctorName}</p>
                <div className="flex flex-wrap gap-1">
                  {p.medicines.slice(0, 3).map((m) => (
                    <span key={m.name} className="text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded-full">
                      {m.name} {m.dosage}
                    </span>
                  ))}
                  {p.medicines.length > 3 && (
                    <span className="text-xs text-gray-400">+{p.medicines.length - 3} more</span>
                  )}
                </div>
              </div>
            ))}
          </Widget>

          {/* Lab Results */}
          <Widget
            title="Lab Results"
            Icon={FlaskConical}
            color="purple"
            emptyMsg="No lab tests ordered"
            action={{ href: "/patient/records", label: "View All" }}
          >
            {data.recentLabs.map((l) => (
              <div key={l._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 border-b last:border-0 border-gray-50">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{l.testName}</p>
                  <p className="text-xs text-gray-400">{format(parseISO(l.createdAt), "dd MMM yyyy")}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {l.resultFlag && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${FLAG_STYLE[l.resultFlag] ?? "bg-gray-100 text-gray-500"}`}>
                      {l.resultFlag}
                    </span>
                  )}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    l.status === "COMPLETED"  ? "bg-green-100 text-green-700" :
                    l.status === "PROCESSING" ? "bg-blue-100 text-blue-700" :
                                               "bg-gray-100 text-gray-500"
                  }`}>{l.status}</span>
                </div>
              </div>
            ))}
          </Widget>

          {/* Outstanding Bills */}
          <Widget
            title="Outstanding Bills"
            Icon={Receipt}
            color="amber"
            emptyMsg="No outstanding bills"
            action={{ href: "/patient/bills", label: "View All" }}
          >
            {data.totalOutstanding > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">Total Due: ₹{data.totalOutstanding.toLocaleString()}</p>
                  <p className="text-xs text-amber-600">Please visit reception to make payment</p>
                </div>
              </div>
            )}
            {data.unpaidBills.map((b) => (
              <div key={b._id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 border-b last:border-0 border-gray-50">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center">
                    <Receipt className="w-3.5 h-3.5 text-amber-600" />
                  </div>
                  <p className="text-sm text-gray-700">Bill #{b._id.slice(-6).toUpperCase()}</p>
                </div>
                <p className="text-sm font-bold text-gray-900">₹{b.totalAmount.toLocaleString()}</p>
              </div>
            ))}
            {data.unpaidBills.length === 0 && data.totalOutstanding === 0 && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle className="w-4 h-4" />All bills paid — you're all clear!
              </div>
            )}
          </Widget>
        </div>
      )}
    </div>
  );
}

function Widget({
  title, Icon, color, emptyMsg, action, children,
}: {
  title: string; Icon: React.ComponentType<{ className?: string }>;
  color: string; emptyMsg: string;
  action: { href: string; label: string };
  children: React.ReactNode;
}) {
  const ICON_COLOR: Record<string, string> = {
    blue:   "text-blue-500",
    green:  "text-green-500",
    purple: "text-purple-500",
    amber:  "text-amber-500",
  };

  const hasChildren = Array.isArray(children)
    ? (children as React.ReactNode[]).some(Boolean)
    : Boolean(children);

  return (
    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
        <Icon className={`w-4 h-4 ${ICON_COLOR[color]}`} />
        <p className="text-sm font-semibold text-gray-700 flex-1">{title}</p>
        <Link href={action.href} className="text-xs text-blue-600 hover:text-blue-800 font-medium">
          {action.label} →
        </Link>
      </div>
      <div className="px-5 py-4">
        {hasChildren ? children : (
          <p className="text-sm text-gray-400 text-center py-2">{emptyMsg}</p>
        )}
      </div>
    </div>
  );
}
