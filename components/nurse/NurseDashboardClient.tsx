"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  Bed, AlertTriangle, Clock, Activity, Users, RefreshCw,
  Loader2, ChevronRight, ClipboardList,
} from "lucide-react";
import Link from "next/link";

const WARDS = ["GENERAL", "ICU", "EMERGENCY", "MATERNITY", "PEDIATRIC"] as const;
type Ward = (typeof WARDS)[number];

const WARD_LABELS: Record<Ward, string> = {
  GENERAL:   "General",
  ICU:       "ICU",
  EMERGENCY: "Emergency",
  MATERNITY: "Maternity",
  PEDIATRIC: "Pediatric",
};

const WARD_COLORS: Record<Ward, { tab: string; badge: string }> = {
  GENERAL:   { tab: "blue",   badge: "bg-blue-100 text-blue-700" },
  ICU:       { tab: "red",    badge: "bg-red-100 text-red-700" },
  EMERGENCY: { tab: "orange", badge: "bg-orange-100 text-orange-700" },
  MATERNITY: { tab: "pink",   badge: "bg-pink-100 text-pink-700" },
  PEDIATRIC: { tab: "purple", badge: "bg-purple-100 text-purple-700" },
};

interface BedData {
  _id: string; bedNumber: string; ward: Ward;
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";
  patient: null | {
    _id: string; name: string; age: number | null; profilePhoto: string | null;
    daysAdmitted: number; lastVitalsAt: string | null; vitalsAbnormal: boolean;
  };
}

export default function NurseDashboardClient({ nurseName }: { nurseName: string }) {
  const [activeWard, setActiveWard] = useState<Ward>("GENERAL");
  const [beds, setBeds]             = useState<BedData[]>([]);
  const [loading, setLoading]       = useState(true);
  const router = useRouter();

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/nurse/beds?ward=${activeWard}`)
      .then((r) => r.ok ? r.json() : [])
      .then(setBeds)
      .finally(() => setLoading(false));
  }, [activeWard]);

  useEffect(() => { load(); }, [load]);

  const occupied     = beds.filter((b) => b.status === "OCCUPIED");
  const available    = beds.filter((b) => b.status === "AVAILABLE").length;
  const maintenance  = beds.filter((b) => b.status === "MAINTENANCE").length;
  const now          = new Date();
  const fourHoursAgo = new Date(now.getTime() - 4 * 60 * 60 * 1000);

  const vitalsDue = occupied.filter((b) =>
    !b.patient?.lastVitalsAt ||
    new Date(b.patient.lastVitalsAt) < fourHoursAgo
  ).length;

  const critical = occupied.filter((b) => b.patient?.vitalsAbnormal).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">Nurse Dashboard</h1>
          <p className="text-sm text-gray-400">Welcome, {nurseName}</p>
        </div>
        <Link
          href="/nurse/handover"
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700"
        >
          <ClipboardList className="w-4 h-4" />Shift Handover
        </Link>
        <button
          onClick={load}
          className="p-2 text-gray-400 hover:text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Bed className="w-4 h-4" />}    label="Occupied Beds"   value={occupied.length}  color="blue" />
        <StatCard icon={<Bed className="w-4 h-4" />}    label="Available Beds"  value={available}        color="green" />
        <StatCard icon={<Clock className="w-4 h-4" />}  label="Vitals Overdue"  value={vitalsDue}        color="amber" />
        <StatCard icon={<AlertTriangle className="w-4 h-4" />} label="Critical Vitals" value={critical}   color="red" />
      </div>

      {/* Ward tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {WARDS.map((w) => (
          <button
            key={w}
            onClick={() => setActiveWard(w)}
            className={`px-4 py-2 text-sm font-medium rounded-xl whitespace-nowrap transition-colors ${
              activeWard === w
                ? "bg-blue-600 text-white"
                : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            {WARD_LABELS[w]}
          </button>
        ))}
      </div>

      {/* Bed grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
        </div>
      ) : beds.length === 0 ? (
        <div className="text-center py-16 text-sm text-gray-400">
          No beds configured for {WARD_LABELS[activeWard]} ward
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {beds.map((bed) => {
            if (bed.status === "AVAILABLE") {
              return (
                <div
                  key={bed._id}
                  className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-4 flex flex-col items-center justify-center min-h-36 gap-2"
                >
                  <Bed className="w-6 h-6 text-gray-300" />
                  <p className="text-xs font-semibold text-gray-400">{bed.bedNumber}</p>
                  <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">Available</span>
                </div>
              );
            }

            if (bed.status === "MAINTENANCE") {
              return (
                <div
                  key={bed._id}
                  className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex flex-col items-center justify-center min-h-36 gap-2 opacity-60"
                >
                  <Bed className="w-6 h-6 text-gray-400" />
                  <p className="text-xs font-semibold text-gray-500">{bed.bedNumber}</p>
                  <span className="text-xs text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">Maintenance</span>
                </div>
              );
            }

            const p = bed.patient;
            if (!p) return null;

            const vitalsOverdue = !p.lastVitalsAt || new Date(p.lastVitalsAt) < fourHoursAgo;

            return (
              <button
                key={bed._id}
                onClick={() => router.push(`/nurse/patients/${p._id}`)}
                className={`bg-white border rounded-2xl p-4 text-left hover:shadow-md transition-shadow flex flex-col gap-3 min-h-36 ${
                  p.vitalsAbnormal ? "border-red-200" : "border-gray-100"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate">{p.name}</p>
                    <p className="text-xs text-gray-400">
                      {p.age !== null ? `${p.age}y` : "?"} · {bed.bedNumber}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {p.vitalsAbnormal && (
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                    )}
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </div>
                </div>

                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Users className="w-3 h-3" />
                    <span>{p.daysAdmitted} day{p.daysAdmitted !== 1 ? "s" : ""} admitted</span>
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs ${vitalsOverdue ? "text-amber-600" : "text-gray-400"}`}>
                    <Activity className="w-3 h-3" />
                    {p.lastVitalsAt
                      ? `Vitals ${formatDistanceToNow(new Date(p.lastVitalsAt))} ago`
                      : "No vitals recorded"}
                    {vitalsOverdue && " ⚠"}
                  </div>
                </div>

                {p.vitalsAbnormal && (
                  <span className="text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full self-start font-medium">
                    Abnormal Vitals
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon, label, value, color,
}: {
  icon: React.ReactNode; label: string; value: number; color: string;
}) {
  const colors: Record<string, string> = {
    blue:  "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    red:   "bg-red-50 text-red-600",
  };
  return (
    <div className="bg-white border border-gray-100 rounded-xl px-4 py-3.5 flex items-center gap-3">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-400">{label}</p>
      </div>
    </div>
  );
}
