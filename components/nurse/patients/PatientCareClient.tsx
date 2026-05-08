"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Loader2, ArrowLeft, Activity, Pill, FileText, Bell } from "lucide-react";
import VitalsTab from "./tabs/VitalsTab";
import MedicationsTab from "./tabs/MedicationsTab";
import DoctorNotesTab from "./tabs/DoctorNotesTab";
import AlertsTab from "./tabs/AlertsTab";

export interface VitalsRecord {
  _id: string;
  vitals: {
    bp?: string; temperature?: number; pulse?: number;
    spo2?: number; weight?: number; height?: number;
  } | null;
  notes: string | null;
  diagnosis: string | null;
  createdAt: string;
}

export interface PatientInfo {
  name: string; age: number | null; bloodGroup: string | null;
  ward: string | null; bedNumber: string | null;
}

const TABS = [
  { id: "vitals",      label: "Vitals",          Icon: Activity },
  { id: "medications", label: "Medications",      Icon: Pill },
  { id: "notes",       label: "Doctor's Notes",   Icon: FileText },
  { id: "alerts",      label: "Alerts",           Icon: Bell },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function PatientCareClient({
  patientId,
  nurseId,
}: {
  patientId: string;
  nurseId: string;
}) {
  const [activeTab, setActiveTab]   = useState<TabId>("vitals");
  const [loading, setLoading]       = useState(true);
  const [patient, setPatient]       = useState<PatientInfo | null>(null);
  const [records, setRecords]       = useState<VitalsRecord[]>([]);
  const loaded = useRef<Set<TabId>>(new Set());

  async function fetchVitals() {
    setLoading(true);
    try {
      const res = await fetch(`/api/nurse/patients/${patientId}/vitals`);
      if (res.ok) {
        const data = await res.json();
        setPatient(data.patient);
        setRecords(data.records);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVitals();
    loaded.current.add("vitals");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  function switchTab(tab: TabId) {
    setActiveTab(tab);
    loaded.current.add(tab);
  }

  if (loading && !patient) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <Link href="/nurse" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex-1">
            <p className="font-bold text-gray-900">{patient?.name ?? "Patient"}</p>
            <p className="text-xs text-gray-400">
              {[
                patient?.age !== null && patient?.age !== undefined ? `${patient.age}y` : null,
                patient?.bloodGroup,
                patient?.ward,
                patient?.bedNumber,
              ].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => switchTab(id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl transition-colors ${
                activeTab === id
                  ? "bg-blue-600 text-white"
                  : "text-gray-500 hover:bg-gray-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        <div className={activeTab === "vitals" ? "block" : "hidden"}>
          <VitalsTab
            patientId={patientId}
            records={records}
            loading={loading}
            onVitalsAdded={(rec) => setRecords((prev) => [rec, ...prev])}
          />
        </div>
        <div className={activeTab === "medications" ? "block" : "hidden"}>
          {loaded.current.has("medications") && (
            <MedicationsTab patientId={patientId} />
          )}
        </div>
        <div className={activeTab === "notes" ? "block" : "hidden"}>
          {loaded.current.has("notes") && (
            <DoctorNotesTab records={records} loading={loading} />
          )}
        </div>
        <div className={activeTab === "alerts" ? "block" : "hidden"}>
          {loaded.current.has("alerts") && (
            <AlertsTab patientId={patientId} patientName={patient?.name ?? "Patient"} />
          )}
        </div>
      </div>
    </div>
  );
}
