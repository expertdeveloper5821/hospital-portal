"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { Loader2, CalendarPlus, Calendar, Clock, X, ChevronDown, ChevronUp } from "lucide-react";

interface Appointment {
  _id: string; date: string; timeSlot: string; status: string;
  reason: string; doctorName: string; departmentName: string;
  notes: string | null; createdAt: string;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING:    "bg-blue-100 text-blue-700",
  CONFIRMED:  "bg-green-100 text-green-700",
  COMPLETED:  "bg-gray-100 text-gray-600",
  CANCELLED:  "bg-red-100 text-red-600",
  NO_SHOW:    "bg-orange-100 text-orange-700",
};

const CANCELLABLE = new Set(["PENDING", "CONFIRMED"]);

export default function AppointmentsClient() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading]           = useState(true);
  const [cancelling, setCancelling]     = useState<string | null>(null);
  const [expanded, setExpanded]         = useState<string | null>(null);
  const [cancelError, setCancelError]   = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/patient/appointments")
      .then((r) => r.ok ? r.json() : [])
      .then(setAppointments)
      .finally(() => setLoading(false));
  }, []);

  async function cancelAppointment(id: string) {
    setCancelError(null);
    setCancelling(id);
    const res = await fetch(`/api/patient/appointments/${id}/cancel`, { method: "PATCH" });
    if (res.ok) {
      setAppointments((prev) =>
        prev.map((a) => a._id === id ? { ...a, status: "CANCELLED" } : a)
      );
    } else {
      const d = await res.json();
      setCancelError(d.error ?? "Cannot cancel this appointment");
    }
    setCancelling(null);
  }

  const upcoming = appointments.filter((a) => ["PENDING", "CONFIRMED"].includes(a.status));
  const past     = appointments.filter((a) => !["PENDING", "CONFIRMED"].includes(a.status));

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">My Appointments</h1>
        <Link
          href="/patient/book"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors"
        >
          <CalendarPlus className="w-4 h-4" />
          Book New
        </Link>
      </div>

      {cancelError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
          {cancelError}
        </div>
      )}

      {appointments.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center space-y-3">
          <Calendar className="w-10 h-10 text-gray-300 mx-auto" />
          <p className="text-sm text-gray-400">No appointments yet</p>
          <Link href="/patient/book" className="inline-block text-sm text-blue-600 font-semibold hover:underline">
            Book your first appointment →
          </Link>
        </div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Upcoming</p>
              {upcoming.map((a) => (
                <AppointmentCard
                  key={a._id}
                  appt={a}
                  expanded={expanded === a._id}
                  onToggle={() => setExpanded(expanded === a._id ? null : a._id)}
                  cancellable={CANCELLABLE.has(a.status)}
                  cancelling={cancelling === a._id}
                  onCancel={() => cancelAppointment(a._id)}
                />
              ))}
            </section>
          )}

          {past.length > 0 && (
            <section className="space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Past</p>
              {past.map((a) => (
                <AppointmentCard
                  key={a._id}
                  appt={a}
                  expanded={expanded === a._id}
                  onToggle={() => setExpanded(expanded === a._id ? null : a._id)}
                  cancellable={false}
                  cancelling={false}
                  onCancel={() => {}}
                />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function AppointmentCard({
  appt, expanded, onToggle, cancellable, cancelling, onCancel,
}: {
  appt: Appointment; expanded: boolean; onToggle: () => void;
  cancellable: boolean; cancelling: boolean; onCancel: () => void;
}) {
  return (
    <div className={`bg-white border rounded-2xl overflow-hidden ${
      appt.status === "PENDING" || appt.status === "CONFIRMED"
        ? "border-blue-100" : "border-gray-100"
    }`}>
      <button
        onClick={onToggle}
        className="w-full px-5 py-4 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors"
      >
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          appt.status === "COMPLETED" ? "bg-gray-100" :
          appt.status === "CANCELLED" ? "bg-red-50" : "bg-blue-50"
        }`}>
          <Calendar className={`w-4 h-4 ${
            appt.status === "COMPLETED" ? "text-gray-400" :
            appt.status === "CANCELLED" ? "text-red-400" : "text-blue-600"
          }`} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">Dr. {appt.doctorName}</p>
          <p className="text-xs text-gray-500">{appt.departmentName}</p>
          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
            <Clock className="w-3 h-3" />
            {format(parseISO(appt.date), "dd MMM yyyy")} · {appt.timeSlot}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_STYLE[appt.status] ?? "bg-gray-100 text-gray-500"}`}>
            {appt.status.replace("_", " ")}
          </span>
          {cancellable && (
            <button
              onClick={(e) => { e.stopPropagation(); onCancel(); }}
              disabled={cancelling}
              className="p-1 text-gray-300 hover:text-red-500 transition-colors"
              title="Cancel appointment"
            >
              {cancelling
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <X className="w-3.5 h-3.5" />
              }
            </button>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-4 border-t border-gray-50 pt-3 space-y-2">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">Reason</p>
            <p className="text-sm text-gray-700">{appt.reason || "—"}</p>
          </div>
          {appt.notes && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">Doctor&apos;s Notes</p>
              <p className="text-sm text-gray-700">{appt.notes}</p>
            </div>
          )}
          <p className="text-xs text-gray-400">Booked on {format(parseISO(appt.createdAt), "dd MMM yyyy")}</p>
        </div>
      )}
    </div>
  );
}
