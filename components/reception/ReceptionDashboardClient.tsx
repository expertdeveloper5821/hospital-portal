"use client";

import { useCallback, useEffect, useState } from "react";
import { format, parseISO, differenceInYears } from "date-fns";
import {
  UserPlus, CalendarPlus, Footprints, BadgeCheck, Clock,
  RefreshCw, Users, CheckCheck, Loader2, AlertCircle,
  Check, X,
} from "lucide-react";
import RegisterPatientPanel from "./RegisterPatientPanel";
import BookAppointmentFlow from "./BookAppointmentFlow";

// ── Types ────────────────────────────────────────────────────────────────────

interface AppointmentRow {
  _id: string;
  date: string;
  timeSlot: string;
  type: string;
  status: string;
  reason: string;
  patientId: string;
  patient: {
    name: string; phone: string | null; email: string;
    profilePhoto: string | null; dob: string | null; bloodGroup: string | null;
  } | null;
  doctorId: string;
  doctor: { name: string; profilePhoto: string | null } | null;
  departmentName: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:    "bg-yellow-100 text-yellow-700",
  CONFIRMED:  "bg-blue-100 text-blue-700",
  COMPLETED:  "bg-green-100 text-green-700",
  CANCELLED:  "bg-red-100 text-red-700",
  NO_SHOW:    "bg-gray-100 text-gray-600",
  IN_PROGRESS:"bg-purple-100 text-purple-700",
};

export default function ReceptionDashboardClient({ userName }: { userName: string }) {
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState("");
  const [checkinId, setCheckinId]       = useState<string | null>(null);
  const [toast, setToast]               = useState("");

  // Modals
  const [showRegister, setShowRegister] = useState(false);
  const [showBook, setShowBook]         = useState(false);
  const [bookType, setBookType]         = useState<"SCHEDULED"|"WALK_IN">("SCHEDULED");

  // Registered patient result
  const [regResult, setRegResult]       = useState<{ name: string; email: string; phone: string; tempPassword: string } | null>(null);

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/reception/appointments?date=${todayStr}`);
      if (!res.ok) throw new Error();
      setAppointments(await res.json());
    } catch {
      setError("Could not load today's appointments.");
    } finally {
      setLoading(false);
    }
  }, [todayStr]);

  useEffect(() => { load(); }, [load]);

  async function checkin(id: string) {
    setCheckinId(id);
    try {
      const res = await fetch(`/api/reception/appointments/${id}/checkin`, { method: "PATCH" });
      if (!res.ok) throw new Error();
      setAppointments((prev) => prev.map((a) => a._id === id ? { ...a, status: "CONFIRMED" } : a));
      showToast("Patient checked in successfully");
    } catch {
      showToast("Check-in failed. Please try again.");
    } finally {
      setCheckinId(null);
    }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  // ── Stats ────────────────────────────────────────────────────────────────

  const total     = appointments.length;
  const checkedIn = appointments.filter((a) => ["CONFIRMED","COMPLETED","IN_PROGRESS"].includes(a.status)).length;
  const pending   = appointments.filter((a) => a.status === "PENDING").length;
  const walkIns   = appointments.filter((a) => a.type === "WALK_IN").length;

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Good {getGreeting()}, {userName.split(" ")[0]}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {format(today, "EEEE, dd MMMM yyyy")}
            {total > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
                {total} appointment{total !== 1 ? "s" : ""} today
              </span>
            )}
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* Registration result banner */}
      {regResult && (
        <div className="mb-5 bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4 text-green-600" />
          </div>
          <div className="flex-1 text-sm">
            <p className="font-semibold text-green-800">Patient registered: {regResult.name}</p>
            <p className="text-green-700 mt-0.5">
              Email: <strong>{regResult.email}</strong> · Temp password: <code className="bg-green-100 px-1.5 py-0.5 rounded font-mono">{regResult.tempPassword}</code>
            </p>
            <p className="text-xs text-green-600 mt-1">Please share these credentials with the patient.</p>
          </div>
          <button onClick={() => setRegResult(null)} className="text-green-500 hover:text-green-700 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* ── Left: Quick Actions ── */}
        <div className="lg:col-span-3 space-y-3">
          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Quick Actions</h2>
            <div className="space-y-2.5">
              <ActionButton
                Icon={UserPlus}
                label="Register Patient"
                color="blue"
                onClick={() => setShowRegister(true)}
              />
              <ActionButton
                Icon={CalendarPlus}
                label="Book Appointment"
                color="purple"
                onClick={() => { setBookType("SCHEDULED"); setShowBook(true); }}
              />
              <ActionButton
                Icon={Footprints}
                label="Walk-in"
                color="teal"
                onClick={() => { setBookType("WALK_IN"); setShowBook(true); }}
              />
            </div>
          </div>
        </div>

        {/* ── Center: Queue ── */}
        <div className="lg:col-span-6">
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Today's Queue</h2>
              <span className="text-xs text-gray-400">{format(today, "dd MMM yyyy")}</span>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm px-5 py-3">
                <AlertCircle className="w-4 h-4" /> {error}
              </div>
            )}

            {loading && !appointments.length ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
              </div>
            ) : appointments.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No appointments today.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {appointments.map((a) => (
                  <li key={a._id} className="px-5 py-3.5 flex items-center gap-3">
                    {/* Time */}
                    <div className="w-16 shrink-0 text-center">
                      <p className="text-xs font-semibold text-gray-800">{a.timeSlot}</p>
                      {a.type === "WALK_IN" && (
                        <span className="text-xs text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded-full">Walk-in</span>
                      )}
                    </div>

                    {/* Patient */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {a.patient?.name ?? "—"}
                      </p>
                      <p className="text-xs text-gray-400 truncate">
                        {a.doctor ? `Dr. ${a.doctor.name}` : ""}{a.departmentName ? ` · ${a.departmentName}` : ""}
                      </p>
                    </div>

                    {/* Status */}
                    <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${STATUS_COLORS[a.status] ?? "bg-gray-100"}`}>
                      {a.status}
                    </span>

                    {/* Check-in button */}
                    {a.status === "PENDING" && (
                      <button
                        onClick={() => checkin(a._id)}
                        disabled={checkinId === a._id}
                        className="shrink-0 flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {checkinId === a._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <BadgeCheck className="w-3.5 h-3.5" />}
                        Check In
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ── Right: Stats ── */}
        <div className="lg:col-span-3 space-y-3">
          <StatCard label="Total Today" value={total} icon={<Users className="w-5 h-5 text-blue-500" />} color="blue" />
          <StatCard label="Checked In"  value={checkedIn} icon={<CheckCheck className="w-5 h-5 text-green-500" />} color="green" />
          <StatCard label="Pending"     value={pending} icon={<Clock className="w-5 h-5 text-yellow-500" />} color="yellow" />
          <StatCard label="Walk-ins"    value={walkIns} icon={<Footprints className="w-5 h-5 text-teal-500" />} color="teal" />
        </div>
      </div>

      {/* Modals */}
      {showRegister && (
        <RegisterPatientPanel
          onClose={() => setShowRegister(false)}
          onCreated={(result) => {
            setShowRegister(false);
            setRegResult(result);
          }}
        />
      )}

      {showBook && (
        <BookAppointmentFlow
          initialType={bookType}
          onClose={() => setShowBook(false)}
          onBooked={(msg) => {
            setShowBook(false);
            showToast(msg);
            load();
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">
          <Check className="w-4 h-4 text-green-400" /> {toast}
        </div>
      )}
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

const COLOR_MAP = {
  blue:   { bg: "bg-blue-50",   text: "text-blue-700",   border: "border-blue-100"   },
  purple: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-100" },
  teal:   { bg: "bg-teal-50",   text: "text-teal-700",   border: "border-teal-100"   },
  green:  { bg: "bg-green-50",  text: "text-green-700",  border: "border-green-100"  },
  yellow: { bg: "bg-yellow-50", text: "text-yellow-700", border: "border-yellow-100" },
};

function ActionButton({ Icon, label, color, onClick }: {
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: keyof typeof COLOR_MAP;
  onClick: () => void;
}) {
  const c = COLOR_MAP[color];
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border ${c.border} ${c.bg} hover:brightness-95 transition-all text-left`}
    >
      <Icon className={`w-5 h-5 ${c.text}`} />
      <span className={`text-sm font-medium ${c.text}`}>{label}</span>
    </button>
  );
}

function StatCard({ label, value, icon, color }: {
  label: string; value: number;
  icon: React.ReactNode; color: keyof typeof COLOR_MAP;
}) {
  const c = COLOR_MAP[color];
  return (
    <div className={`bg-white border border-gray-100 rounded-xl px-4 py-3.5 flex items-center gap-3`}>
      <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center shrink-0`}>{icon}</div>
      <div>
        <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-400 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
