"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  format, addDays, startOfDay, isSameDay,
} from "date-fns";
import {
  Bell, CalendarDays, CheckCircle, Activity, Users,
  Clock, ChevronDown, ChevronUp, Check, XCircle,
  AlertTriangle, Play, User,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Patient {
  _id: string;
  name: string;
  email: string;
  profilePhoto: string | null;
}

interface AppointmentDTO {
  _id: string;
  date: string;
  timeSlot: string;
  status: string;
  type: string;
  reason: string;
  patient: Patient | null;
}

interface Stats {
  todayTotal:      number;
  completedToday:  number;
  pendingLab:      number;
  monthPatients:   number;
  unreadNotifs:    number;
}

interface NotificationItem {
  _id:       string;
  type:      string;
  message:   string;
  isRead:    boolean;
  link:      string | null;
  createdAt: string;
}

// ── Constants ──────────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<string, string> = {
  PENDING:   "warning",
  CONFIRMED: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  NO_SHOW:   "destructive",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING:   "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW:   "No Show",
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function initials(name: string) {
  return name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function PatientAvatar({ patient }: { patient: Patient | null }) {
  if (!patient) {
    return (
      <div className="w-9 h-9 rounded-full bg-gray-100 border flex items-center justify-center shrink-0">
        <User className="w-4 h-4 text-gray-400" />
      </div>
    );
  }
  if (patient.profilePhoto) {
    return (
      <img src={patient.profilePhoto} alt={patient.name}
        className="w-9 h-9 rounded-full object-cover shrink-0 border" />
    );
  }
  return (
    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
      <span className="text-xs font-semibold text-primary">{initials(patient.name)}</span>
    </div>
  );
}

function AppointmentRow({
  appt,
  onStatusChange,
}: {
  appt: AppointmentDTO;
  onStatusChange: (id: string, status: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  const update = async (status: string) => {
    setBusy(true);
    try { await onStatusChange(appt._id, status); } finally { setBusy(false); }
  };

  const terminal = ["COMPLETED", "CANCELLED", "NO_SHOW"].includes(appt.status);

  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-lg border bg-white hover:bg-gray-50/60 transition-colors">
      {/* Time */}
      <div className="w-14 text-center shrink-0">
        <Clock className="w-3 h-3 mx-auto text-muted-foreground" />
        <span className="block text-xs font-mono text-muted-foreground leading-none mt-0.5">
          {appt.timeSlot}
        </span>
      </div>

      {/* Avatar */}
      <PatientAvatar patient={appt.patient} />

      {/* Patient info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{appt.patient?.name ?? "Unknown patient"}</p>
        {appt.reason && (
          <p className="text-xs text-muted-foreground truncate max-w-xs">{appt.reason}</p>
        )}
      </div>

      {/* Status badge */}
      <Badge variant={(STATUS_BADGE[appt.status] ?? "default") as any} className="text-xs shrink-0">
        {STATUS_LABEL[appt.status] ?? appt.status}
      </Badge>

      {/* Action buttons */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Start Consultation */}
        {appt.status === "CONFIRMED" ? (
          <Button asChild size="sm" className="h-7 text-xs gap-1">
            <Link href={`/doctor/appointments/${appt._id}`}>
              <Play className="w-3 h-3" /> Start
            </Link>
          </Button>
        ) : (
          <Button size="sm" className="h-7 text-xs gap-1" disabled>
            <Play className="w-3 h-3" /> Start
          </Button>
        )}

        {/* Status transitions — hidden for terminal states */}
        {!terminal && (
          <>
            {appt.status === "PENDING" && (
              <Button
                variant="outline" size="sm" className="h-7 text-xs gap-1"
                disabled={busy} onClick={() => update("CONFIRMED")}
                title="Confirm appointment"
              >
                <Check className="w-3 h-3" /> Confirm
              </Button>
            )}
            <Button
              variant="ghost" size="sm" className="h-7 text-xs gap-1 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
              disabled={busy} onClick={() => update("NO_SHOW")}
              title="Mark as no-show"
            >
              <AlertTriangle className="w-3 h-3" />
              <span className="hidden sm:inline">No Show</span>
            </Button>
            <Button
              variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-red-50"
              disabled={busy} onClick={() => update("CANCELLED")}
              title="Cancel appointment"
            >
              <XCircle className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Notification Panel ─────────────────────────────────────────────────────────

function NotificationPanel({
  open,
  items,
  unread,
  onMarkAllRead,
}: {
  open: boolean;
  items: NotificationItem[];
  unread: number;
  onMarkAllRead: () => void;
}) {
  if (!open) return null;
  return (
    <div className="absolute right-0 top-11 w-80 bg-white rounded-xl border shadow-xl z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
        <span className="font-semibold text-sm">Notifications</span>
        {unread > 0 && (
          <Button variant="ghost" size="sm" className="h-6 text-xs text-primary" onClick={onMarkAllRead}>
            Mark all read
          </Button>
        )}
      </div>
      <div className="max-h-72 overflow-y-auto divide-y">
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No notifications</p>
        ) : items.map((n) => (
          <div
            key={n._id}
            className={cn("px-4 py-3 hover:bg-gray-50 transition-colors", !n.isRead && "bg-blue-50/50")}
          >
            <div className="flex items-start gap-2">
              {!n.isRead && (
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              )}
              <div className={cn(!n.isRead ? "" : "ml-3.5")}>
                <p className="text-sm">{n.message}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {format(new Date(n.createdAt), "d MMM, h:mm a")}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Upcoming compact row ───────────────────────────────────────────────────────

function UpcomingDay({ day, appts }: { day: Date; appts: AppointmentDTO[] }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {format(day, "EEE, d MMM")}
        </span>
        {appts.length > 0 && (
          <span className="text-[10px] bg-primary/10 text-primary rounded-full px-2 py-px font-medium">
            {appts.length}
          </span>
        )}
      </div>
      {appts.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No appointments</p>
      ) : (
        <div className="space-y-1">
          {appts.map((a) => (
            <div key={a._id} className="flex items-center gap-2 text-sm">
              <span className="font-mono text-xs text-muted-foreground w-12 shrink-0">{a.timeSlot}</span>
              <span className="truncate flex-1 text-xs">{a.patient?.name ?? "—"}</span>
              <Badge
                variant={(STATUS_BADGE[a.status] ?? "default") as any}
                className="text-[10px] px-1.5 py-px shrink-0"
              >
                {STATUS_LABEL[a.status] ?? a.status}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function DoctorDashboardClient({
  userName,
}: {
  userName: string;
  userId: string;
}) {
  const [today]         = useState(() => startOfDay(new Date()));
  const weekDays        = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  const [selectedDate,  setSelectedDate]  = useState<Date>(today);
  const [weekAppts,     setWeekAppts]     = useState<Record<string, AppointmentDTO[]>>({});
  const [stats,         setStats]         = useState<Stats | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unread,        setUnread]        = useState(0);
  const [notifOpen,     setNotifOpen]     = useState(false);
  const [upcomingOpen,  setUpcomingOpen]  = useState(false);
  const [loadingAppts,  setLoadingAppts]  = useState(true);

  const notifRef = useRef<HTMLDivElement>(null);

  // Close notification panel on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [notifOpen]);

  const fetchStats = useCallback(async () => {
    const r = await fetch("/api/doctor/stats");
    if (r.ok) {
      const data: Stats = await r.json();
      setStats(data);
      setUnread(data.unreadNotifs);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    const r = await fetch("/api/doctor/notifications");
    if (r.ok) {
      const data = await r.json();
      setNotifications(data.items);
      setUnread(data.unread);
    }
  }, []);

  const fetchWeekAppts = useCallback(async () => {
    const from = format(today, "yyyy-MM-dd");
    const to   = format(addDays(today, 6), "yyyy-MM-dd");
    const r    = await fetch(`/api/doctor/appointments?from=${from}&to=${to}`);
    if (!r.ok) return;
    const data = await r.json();
    const grouped: Record<string, AppointmentDTO[]> = {};
    for (const a of data.appointments as AppointmentDTO[]) {
      const key = format(new Date(a.date), "yyyy-MM-dd");
      (grouped[key] ??= []).push(a);
    }
    setWeekAppts(grouped);
    setLoadingAppts(false);
  }, [today]);

  // Mount: fetch everything in parallel
  useEffect(() => {
    Promise.all([fetchStats(), fetchWeekAppts(), fetchNotifications()]);
  }, [fetchStats, fetchWeekAppts, fetchNotifications]);

  // Status update — optimistic-ish: patch then full refetch
  const handleStatusChange = useCallback(async (id: string, status: string) => {
    const r = await fetch(`/api/doctor/appointments/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (r.ok) {
      await Promise.all([fetchWeekAppts(), fetchStats()]);
    }
  }, [fetchWeekAppts, fetchStats]);

  const markAllRead = useCallback(async () => {
    await fetch("/api/doctor/notifications", { method: "PATCH" });
    setUnread(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  // Derived
  const selectedKey   = format(selectedDate, "yyyy-MM-dd");
  const displayAppts  = weekAppts[selectedKey] ?? [];
  const isToday       = isSameDay(selectedDate, today);
  const upcomingDays  = weekDays.slice(1); // tomorrow → today+6
  const displayName   = userName.replace(/^Dr\.?\s*/i, "").trim();

  const STAT_CARDS = [
    { label: "Today's Appointments", value: stats?.todayTotal,     icon: CalendarDays, color: "text-blue-600",   bg: "bg-blue-50" },
    { label: "Completed Today",       value: stats?.completedToday, icon: CheckCircle,  color: "text-green-600",  bg: "bg-green-50" },
    { label: "Pending Lab Results",   value: stats?.pendingLab,     icon: Activity,     color: "text-amber-600",  bg: "bg-amber-50" },
    { label: "Patients This Month",   value: stats?.monthPatients,  icon: Users,        color: "text-violet-600", bg: "bg-violet-50" },
  ] as const;

  return (
    <div className="space-y-6">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {greeting()}, Dr. {displayName}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {format(new Date(), "EEEE, d MMMM yyyy")}
          </p>
        </div>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <Button
            variant="outline"
            size="icon"
            className="relative"
            onClick={() => {
              setNotifOpen((o) => !o);
              if (!notifOpen) fetchNotifications();
            }}
          >
            <Bell className="w-5 h-5" />
            {unread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center px-0.5">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Button>
          <NotificationPanel
            open={notifOpen}
            items={notifications}
            unread={unread}
            onMarkAllRead={markAllRead}
          />
        </div>
      </div>

      {/* ── Stats row ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {STAT_CARDS.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", bg)}>
                <Icon className={cn("w-5 h-5", color)} />
              </div>
              <p className={cn("text-2xl font-bold", color)}>
                {value ?? "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Week strip ──────────────────────────────────────────────────────── */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {weekDays.map((day) => {
          const key        = format(day, "yyyy-MM-dd");
          const selected   = isSameDay(day, selectedDate);
          const current    = isSameDay(day, today);
          const hasAppts   = (weekAppts[key]?.length ?? 0) > 0;

          return (
            <button
              key={key}
              onClick={() => setSelectedDate(day)}
              className={cn(
                "flex flex-col items-center gap-0.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : current
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "bg-white border text-gray-600 hover:bg-gray-50"
              )}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                {format(day, "EEE")}
              </span>
              <span className="text-lg font-bold leading-none">{format(day, "d")}</span>
              {/* Appointment indicator dot */}
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full mt-0.5 transition-colors",
                  hasAppts
                    ? selected ? "bg-white/70" : "bg-primary"
                    : "bg-transparent"
                )}
              />
            </button>
          );
        })}
      </div>

      {/* ── Appointment list ─────────────────────────────────────────────────── */}
      <section>
        <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
          {isToday ? "Today's Queue" : format(selectedDate, "EEEE, d MMMM")}
          {displayAppts.length > 0 && (
            <span className="text-xs font-normal text-muted-foreground">
              {displayAppts.length} appointment{displayAppts.length !== 1 ? "s" : ""}
            </span>
          )}
        </h3>

        {loadingAppts ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[60px] rounded-lg border bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : displayAppts.length === 0 ? (
          <div className="py-14 text-center border rounded-xl bg-white">
            <CalendarDays className="w-10 h-10 mx-auto text-gray-200 mb-3" />
            <p className="text-sm font-medium text-gray-500">
              No appointments {isToday ? "scheduled for today" : `on ${format(selectedDate, "EEEE")}`}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {displayAppts.map((appt) => (
              <AppointmentRow
                key={appt._id}
                appt={appt}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── Upcoming section (collapsible) ───────────────────────────────────── */}
      <div className="rounded-xl border bg-white overflow-hidden">
        <button
          className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors"
          onClick={() => setUpcomingOpen((o) => !o)}
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-gray-900">Upcoming — Next 7 Days</span>
            {!loadingAppts && (() => {
              const total = upcomingDays.reduce(
                (s, d) => s + (weekAppts[format(d, "yyyy-MM-dd")]?.length ?? 0), 0
              );
              return total > 0 ? (
                <span className="text-xs bg-primary/10 text-primary rounded-full px-2 py-px font-medium">
                  {total}
                </span>
              ) : null;
            })()}
          </div>
          {upcomingOpen
            ? <ChevronUp className="w-4 h-4 text-gray-400" />
            : <ChevronDown className="w-4 h-4 text-gray-400" />
          }
        </button>

        {upcomingOpen && (
          <div className="border-t divide-y">
            {upcomingDays.map((day) => (
              <UpcomingDay
                key={format(day, "yyyy-MM-dd")}
                day={day}
                appts={weekAppts[format(day, "yyyy-MM-dd")] ?? []}
              />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
