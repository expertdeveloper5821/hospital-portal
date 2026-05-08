"use client";

import { useState, useEffect } from "react";
import { BedDouble, User, AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface BedPatient {
  bedId: string;
  bedNumber: string;
  ward: string;
  patient: {
    _id: string;
    name: string;
    age: number | null;
    profilePhoto: string | null;
    daysAdmitted: number;
    vitalsAbnormal: boolean;
  } | null;
}

export default function NursePatientsClient() {
  const [beds, setBeds]       = useState<BedPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");

  async function fetchPatients() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/nurse/beds");
      if (!res.ok) throw new Error("Failed to load");
      const json: any[] = await res.json();
      const occupied = json.filter((b) => b.status === "OCCUPIED" && b.patient);
      setBeds(occupied.map((b) => ({
        bedId:    String(b._id),
        bedNumber: b.bedNumber,
        ward:      b.ward,
        patient:   b.patient ?? null,
      })));
    } catch {
      setError("Could not load patients. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchPatients(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admitted Patients</h1>
          <p className="text-sm text-muted-foreground">Patients currently under your ward care</p>
        </div>
        <button
          onClick={fetchPatients}
          className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-36 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <AlertTriangle className="w-10 h-10 text-red-400 mb-3" />
          <p className="font-medium text-gray-700">{error}</p>
          <button onClick={fetchPatients} className="mt-3 text-sm text-primary underline">Try again</button>
        </div>
      ) : beds.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <BedDouble className="w-12 h-12 text-gray-300 mb-3" />
          <p className="font-medium text-gray-500">No admitted patients</p>
          <p className="text-sm text-muted-foreground">All beds are currently unoccupied</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{beds.length} patient{beds.length !== 1 ? "s" : ""} admitted</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {beds.map((bed) => (
              <Link
                key={bed.bedId}
                href={`/nurse/patients/${bed.patient?._id}`}
                className={cn(
                  "bg-white rounded-xl border p-4 hover:shadow-md transition-shadow block",
                  bed.patient?.vitalsAbnormal ? "border-red-300 bg-red-50/30" : "border-gray-200"
                )}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BedDouble className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-500">
                      Bed {bed.bedNumber} · {bed.ward}
                    </span>
                  </div>
                  {bed.patient?.vitalsAbnormal && (
                    <span className="flex items-center gap-1 text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3" />
                      Alert
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    {bed.patient?.profilePhoto ? (
                      <img src={bed.patient.profilePhoto} className="w-10 h-10 rounded-full object-cover" alt="" />
                    ) : (
                      <User className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-gray-900 truncate">{bed.patient?.name ?? "Unknown"}</p>
                    {bed.patient?.age != null && (
                      <p className="text-xs text-muted-foreground">{bed.patient.age} years old</p>
                    )}
                  </div>
                </div>

                {bed.patient?.daysAdmitted != null && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Admitted {bed.patient.daysAdmitted === 0 ? "today" : `${bed.patient.daysAdmitted}d ago`}
                  </p>
                )}

                <div className="mt-3 pt-3 border-t border-gray-100 flex justify-end">
                  <span className="text-xs font-medium text-primary">View care plan →</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
