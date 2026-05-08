"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { ClipboardList, Loader2, CheckCircle, ChevronDown, Plus, X } from "lucide-react";
import Link from "next/link";

const WARDS   = ["GENERAL", "ICU", "EMERGENCY", "MATERNITY", "PEDIATRIC"] as const;
const SHIFTS  = ["MORNING", "EVENING", "NIGHT"] as const;
const CONDITIONS = ["Stable", "Improved", "Deteriorating", "Critical", "Comfortable", "Discharged"];

interface BedPatient {
  patientId: string; name: string; bedNumber: string; age: number | null;
}

interface PatientSummary {
  patientId: string; patientName: string; bedNumber: string;
  condition: string; medicationsGiven: string[]; vitalsSummary: string; notes: string;
  medInput: string;
}

export default function HandoverClient({ nurseName }: { nurseName: string }) {
  const [ward, setWard]             = useState<string>("GENERAL");
  const [shift, setShift]           = useState<string>("MORNING");
  const [patients, setPatients]     = useState<BedPatient[]>([]);
  const [loading, setLoading]       = useState(false);
  const [summaries, setSummaries]   = useState<PatientSummary[]>([]);
  const [wardNotes, setWardNotes]   = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(false);
  const [error, setError]           = useState("");

  const loadPatients = useCallback(() => {
    setLoading(true);
    fetch(`/api/nurse/beds?ward=${ward}`)
      .then((r) => r.ok ? r.json() : [])
      .then((beds: { status: string; patient: { _id: string; name: string; age: number | null } | null; bedNumber: string }[]) => {
        const occupied = beds
          .filter((b) => b.status === "OCCUPIED" && b.patient)
          .map((b) => ({
            patientId: b.patient!._id,
            name:      b.patient!.name,
            bedNumber: b.bedNumber,
            age:       b.patient!.age,
          }));
        setPatients(occupied);
        setSummaries(
          occupied.map((p) => ({
            patientId:        p.patientId,
            patientName:      p.name,
            bedNumber:        p.bedNumber,
            condition:        "",
            medicationsGiven: [],
            vitalsSummary:    "",
            notes:            "",
            medInput:         "",
          }))
        );
      })
      .finally(() => setLoading(false));
  }, [ward]);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  function updateSummary<K extends keyof PatientSummary>(
    patientId: string, key: K, value: PatientSummary[K]
  ) {
    setSummaries((prev) =>
      prev.map((s) => s.patientId === patientId ? { ...s, [key]: value } : s)
    );
  }

  function addMed(patientId: string) {
    setSummaries((prev) =>
      prev.map((s) => {
        if (s.patientId !== patientId || !s.medInput.trim()) return s;
        return {
          ...s,
          medicationsGiven: [...s.medicationsGiven, s.medInput.trim()],
          medInput: "",
        };
      })
    );
  }

  function removeMed(patientId: string, med: string) {
    setSummaries((prev) =>
      prev.map((s) =>
        s.patientId !== patientId ? s :
        { ...s, medicationsGiven: s.medicationsGiven.filter((m) => m !== med) }
      )
    );
  }

  async function handleSubmit() {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/nurse/handover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ward,
          shift,
          notes: wardNotes,
          patientSummaries: summaries.map(({ medInput: _, ...s }) => s),
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        const d = await res.json();
        setError(d.error ?? "Failed to submit handover");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <CheckCircle className="w-16 h-16 text-green-500" />
        <h2 className="text-xl font-bold text-gray-900">Handover Submitted</h2>
        <p className="text-sm text-gray-400">
          {shift} shift handover for {ward} ward — {format(new Date(), "dd MMM yyyy, HH:mm")}
        </p>
        <Link
          href="/nurse"
          className="mt-2 bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <ClipboardList className="w-5 h-5 text-indigo-600" />
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">Shift Handover</h1>
          <p className="text-xs text-gray-400">Nurse: {nurseName} · {format(new Date(), "dd MMM yyyy")}</p>
        </div>
        <Link href="/nurse" className="text-sm text-gray-500 hover:text-gray-700">Cancel</Link>
      </div>

      {/* Ward & shift selectors */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Ward</label>
          <div className="relative">
            <select
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="w-full appearance-none pl-3 pr-8 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {WARDS.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Shift</label>
          <div className="flex gap-2">
            {SHIFTS.map((s) => (
              <button
                key={s}
                onClick={() => setShift(s)}
                className={`flex-1 py-2.5 text-xs font-semibold rounded-xl border transition-colors ${
                  shift === s
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {s === "MORNING" ? "🌅" : s === "EVENING" ? "🌇" : "🌙"} {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Patient summaries */}
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
      ) : patients.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-8">No occupied beds in {ward} ward</p>
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-gray-700">
            Patient Summaries ({patients.length} patient{patients.length !== 1 ? "s" : ""})
          </p>
          {summaries.map((s) => (
            <div key={s.patientId} className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-50 bg-gray-50">
                <p className="font-semibold text-gray-900 text-sm">{s.patientName}</p>
                <p className="text-xs text-gray-400">Bed {s.bedNumber}</p>
              </div>
              <div className="p-5 space-y-4">
                {/* Condition */}
                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-2">Condition</label>
                  <div className="flex flex-wrap gap-2">
                    {CONDITIONS.map((c) => (
                      <button
                        key={c}
                        onClick={() => updateSummary(s.patientId, "condition", c)}
                        className={`text-xs px-3 py-1.5 rounded-xl border transition-colors ${
                          s.condition === c
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Medications given */}
                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-2">Medications Given</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {s.medicationsGiven.map((m) => (
                      <span key={m} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                        {m}
                        <button onClick={() => removeMed(s.patientId, m)}><X className="w-2.5 h-2.5" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={s.medInput}
                      onChange={(e) => updateSummary(s.patientId, "medInput", e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addMed(s.patientId)}
                      placeholder="Add medication..."
                      className="flex-1 border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      onClick={() => addMed(s.patientId)}
                      className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-xl text-xs hover:bg-gray-200"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Vitals summary */}
                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Vitals Summary</label>
                  <input
                    value={s.vitalsSummary}
                    onChange={(e) => updateSummary(s.patientId, "vitalsSummary", e.target.value)}
                    placeholder="e.g. BP 120/80, Temp 37°C, Pulse 72 bpm, SpO₂ 98%"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Special notes */}
                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Special Notes</label>
                  <textarea
                    rows={2}
                    value={s.notes}
                    onChange={(e) => updateSummary(s.patientId, "notes", e.target.value)}
                    placeholder="Any special observations, concerns or instructions..."
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* General ward notes */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-2">General Ward Notes</label>
        <textarea
          rows={3}
          value={wardNotes}
          onChange={(e) => setWardNotes(e.target.value)}
          placeholder="Overall ward status, equipment issues, pending tasks for next shift..."
          className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full bg-indigo-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        Submit Handover Report
      </button>
    </div>
  );
}
