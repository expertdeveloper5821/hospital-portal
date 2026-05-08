"use client";

import { useState, useEffect, useCallback } from "react";
import { CalendarDays, Clock, User, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Appointment {
  _id: string;
  date: string;
  timeSlot: string;
  status: string;
  type: string;
  reason: string;
  patient: { _id: string; name: string; email: string; profilePhoto: string | null } | null;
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

export default function DoctorAppointmentsPage() {
  const [date, setDate]           = useState<Date>(new Date());
  const [appointments, setAppts]  = useState<Appointment[]>([]);
  const [loading, setLoading]     = useState(true);

  const fetchAppts = useCallback(async (d: Date) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/doctor/appointments?date=${toDateStr(d)}`);
      const json = await res.json();
      setAppts(json.appointments ?? []);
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
        <p className="text-sm text-muted-foreground">Your daily appointment schedule</p>
      </div>

      {/* Date navigator */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => shiftDay(-1)}
          className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg min-w-[180px] justify-center">
          <CalendarDays className="w-4 h-4 text-primary" />
          <span className="font-medium text-sm">
            {isToday ? "Today — " : ""}
            {date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>
        <button
          onClick={() => shiftDay(1)}
          className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        {!isToday && (
          <button
            onClick={() => setDate(new Date())}
            className="px-3 py-2 text-sm text-primary border border-primary rounded-lg hover:bg-primary/5 transition-colors"
          >
            Today
          </button>
        )}
        <span className="ml-auto text-sm text-muted-foreground">
          {appointments.length} appointment{appointments.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <CalendarDays className="w-12 h-12 text-gray-300 mb-3" />
          <p className="font-medium text-gray-500">No appointments scheduled</p>
          <p className="text-sm text-muted-foreground">for {date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => (
            <div
              key={appt._id}
              className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex-shrink-0 w-14 text-center">
                <Clock className="w-4 h-4 text-primary mx-auto mb-0.5" />
                <span className="text-xs font-semibold text-gray-700">{appt.timeSlot}</span>
              </div>

              <div className="w-px h-10 bg-gray-200" />

              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  {appt.patient?.profilePhoto ? (
                    <img src={appt.patient.profilePhoto} className="w-9 h-9 rounded-full object-cover" alt="" />
                  ) : (
                    <User className="w-4 h-4 text-primary" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm text-gray-900 truncate">{appt.patient?.name ?? "Unknown"}</p>
                  <p className="text-xs text-muted-foreground truncate">{appt.patient?.email}</p>
                </div>
              </div>

              <div className="hidden sm:block text-sm text-gray-600 max-w-[200px] truncate">
                {appt.reason || <span className="text-muted-foreground italic">No reason provided</span>}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{appt.type}</span>
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_COLORS[appt.status] ?? "bg-gray-100 text-gray-600")}>
                  {appt.status}
                </span>
              </div>

              <a
                href={`/doctor/consultation/${appt._id}`}
                className="shrink-0 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                Open
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
