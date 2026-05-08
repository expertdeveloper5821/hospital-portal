"use client";

import { useState, useEffect, useCallback } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, User, Clock, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";

interface Appointment {
  _id: string;
  date: string;
  timeSlot: string;
  type: string;
  status: string;
  reason: string;
  patient: { name: string; phone: string | null; email: string; gender: string | null } | null;
  doctor: { name: string } | null;
  departmentName: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:   "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
  NO_SHOW:   "bg-gray-100 text-gray-600",
};

function toDateStr(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function ReceptionAppointmentsClient() {
  const [date, setDate]           = useState(new Date());
  const [appointments, setAppts]  = useState<Appointment[]>([]);
  const [loading, setLoading]     = useState(true);

  const fetchAppts = useCallback(async (d: Date) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reception/appointments?date=${toDateStr(d)}`);
      const json = await res.json();
      setAppts(Array.isArray(json) ? json : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAppts(date); }, [date, fetchAppts]);

  function shiftDay(delta: number) {
    const d = new Date(date);
    d.setDate(d.getDate() + delta);
    setDate(d);
  }

  const isToday = toDateStr(date) === toDateStr(new Date());

  const counts = appointments.reduce<Record<string, number>>((acc, a) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <p className="text-sm text-muted-foreground">Daily appointment schedule</p>
      </div>

      {/* Date navigator */}
      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={() => shiftDay(-1)} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg min-w-[200px] justify-center">
          <CalendarDays className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">
            {isToday ? "Today — " : ""}
            {date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>
        <button onClick={() => shiftDay(1)} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">
          <ChevronRight className="w-4 h-4" />
        </button>
        {!isToday && (
          <button onClick={() => setDate(new Date())} className="px-3 py-2 text-sm text-primary border border-primary rounded-lg hover:bg-primary/5">
            Today
          </button>
        )}

        {/* Status counts */}
        {!loading && appointments.length > 0 && (
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            {Object.entries(counts).map(([status, count]) => (
              <span key={status} className={cn("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_COLORS[status] ?? "bg-gray-100 text-gray-600")}>
                {count} {status}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <CalendarDays className="w-12 h-12 text-gray-300 mb-3" />
          <p className="font-medium text-gray-500">No appointments scheduled</p>
          <p className="text-sm text-muted-foreground">
            for {date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => (
            <div
              key={appt._id}
              className="bg-white rounded-xl border border-gray-200 p-4 flex items-start gap-4 hover:shadow-sm transition-shadow"
            >
              {/* Time */}
              <div className="shrink-0 w-14 text-center pt-0.5">
                <Clock className="w-4 h-4 text-primary mx-auto mb-0.5" />
                <span className="text-xs font-semibold text-gray-700">{appt.timeSlot}</span>
              </div>

              <div className="w-px h-12 bg-gray-200 shrink-0" />

              {/* Patient */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="font-semibold text-sm text-gray-900 truncate">{appt.patient?.name ?? "—"}</span>
                  {appt.patient?.phone && (
                    <span className="text-xs text-muted-foreground">{appt.patient.phone}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="text-xs text-muted-foreground truncate">
                    Dr. {appt.doctor?.name ?? "—"} · {appt.departmentName}
                  </span>
                </div>
                {appt.reason && (
                  <p className="text-xs text-gray-500 mt-1 truncate">{appt.reason}</p>
                )}
              </div>

              {/* Status + type */}
              <div className="shrink-0 flex flex-col items-end gap-1.5">
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_COLORS[appt.status] ?? "bg-gray-100 text-gray-600")}>
                  {appt.status}
                </span>
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">{appt.type}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
