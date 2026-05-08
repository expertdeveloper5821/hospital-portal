"use client";

import { useState } from "react";
import { format, parseISO, subHours } from "date-fns";
import { Loader2, Plus, X, Activity, Thermometer, Heart, Wind, Weight } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import type { VitalsRecord } from "../PatientCareClient";

interface Props {
  patientId: string;
  records: VitalsRecord[];
  loading: boolean;
  onVitalsAdded: (rec: VitalsRecord) => void;
}

interface FormState {
  bp: string; temperature: string; pulse: string;
  spo2: string; weight: string; height: string; notes: string;
}

const BLANK: FormState = { bp: "", temperature: "", pulse: "", spo2: "", weight: "", height: "", notes: "" };

function parseSystolic(bp: string | undefined): number | null {
  if (!bp) return null;
  const n = parseInt(bp.split("/")[0]);
  return isNaN(n) ? null : n;
}

function parseDiastolic(bp: string | undefined): number | null {
  if (!bp) return null;
  const parts = bp.split("/");
  if (parts.length < 2) return null;
  const n = parseInt(parts[1]);
  return isNaN(n) ? null : n;
}

export default function VitalsTab({ patientId, records, loading, onVitalsAdded }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState<FormState>({ ...BLANK });
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");

  const latest = records.find((r) => r.vitals);

  async function handleSave() {
    setError("");
    if (!form.bp && !form.temperature && !form.pulse && !form.spo2 && !form.weight) {
      setError("Enter at least one vital sign.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/nurse/patients/${patientId}/vitals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bp:          form.bp || undefined,
          temperature: form.temperature ? parseFloat(form.temperature) : undefined,
          pulse:       form.pulse ? parseInt(form.pulse) : undefined,
          spo2:        form.spo2 ? parseFloat(form.spo2) : undefined,
          weight:      form.weight ? parseFloat(form.weight) : undefined,
          height:      form.height ? parseFloat(form.height) : undefined,
          notes:       form.notes || undefined,
        }),
      });
      if (res.ok) {
        const rec = await res.json();
        onVitalsAdded(rec);
        setForm({ ...BLANK });
        setShowForm(false);
      } else {
        const d = await res.json();
        setError(d.error ?? "Failed to save vitals");
      }
    } finally {
      setSaving(false);
    }
  }

  // Chart data: last 24h records with vitals
  const cutoff   = subHours(new Date(), 24);
  const chartData = records
    .filter((r) => r.vitals && new Date(r.createdAt) >= cutoff)
    .map((r) => ({
      time:        format(parseISO(r.createdAt), "HH:mm"),
      systolic:    parseSystolic(r.vitals?.bp ?? undefined),
      diastolic:   parseDiastolic(r.vitals?.bp ?? undefined),
      temperature: r.vitals?.temperature ?? null,
      pulse:       r.vitals?.pulse ?? null,
      spo2:        r.vitals?.spo2 ?? null,
    }))
    .reverse();

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Latest vitals stat cards */}
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <VitalCard icon={<Activity className="w-4 h-4" />}    label="Blood Pressure" value={latest?.vitals?.bp ?? "—"}               unit=""     color="red" />
          <VitalCard icon={<Thermometer className="w-4 h-4" />} label="Temperature"    value={latest?.vitals?.temperature?.toFixed(1) ?? "—"} unit="°C"   color="orange" />
          <VitalCard icon={<Heart className="w-4 h-4" />}       label="Pulse"          value={latest?.vitals?.pulse?.toString() ?? "—"}        unit="bpm"  color="pink" />
          <VitalCard icon={<Wind className="w-4 h-4" />}        label="SpO₂"           value={latest?.vitals?.spo2?.toString() ?? "—"}          unit="%"    color="blue" />
          <VitalCard icon={<Weight className="w-4 h-4" />}      label="Weight"         value={latest?.vitals?.weight?.toString() ?? "—"}        unit="kg"   color="teal" />
        </div>
      )}

      {/* Record vitals button / form */}
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />Record Vitals
        </button>
      ) : (
        <div className="bg-white border border-gray-100 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-gray-900 text-sm">Record Vitals</p>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>{format(new Date(), "dd MMM yyyy, HH:mm")}</span>
              <button onClick={() => { setShowForm(false); setError(""); }} className="p-1 rounded hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Blood Pressure" placeholder="120/80" value={form.bp}          onChange={(v) => setForm((p) => ({ ...p, bp: v }))} />
            <Field label="Temperature (°C)" placeholder="37.0"  value={form.temperature} onChange={(v) => setForm((p) => ({ ...p, temperature: v }))} type="number" />
            <Field label="Pulse (bpm)"    placeholder="72"      value={form.pulse}       onChange={(v) => setForm((p) => ({ ...p, pulse: v }))} type="number" />
            <Field label="SpO₂ (%)"       placeholder="98"      value={form.spo2}        onChange={(v) => setForm((p) => ({ ...p, spo2: v }))} type="number" />
            <Field label="Weight (kg)"    placeholder="70"      value={form.weight}      onChange={(v) => setForm((p) => ({ ...p, weight: v }))} type="number" />
            <Field label="Height (cm)"    placeholder="170"     value={form.height}      onChange={(v) => setForm((p) => ({ ...p, height: v }))} type="number" />
            <div className="col-span-2 sm:col-span-3">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">Notes</label>
              <input
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Additional observations..."
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex gap-3">
            <button
              onClick={() => { setShowForm(false); setError(""); }}
              className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 bg-blue-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}Save Vitals
            </button>
          </div>
        </div>
      )}

      {/* Charts */}
      {chartData.length > 1 && (
        <div className="space-y-4">
          <p className="text-sm font-semibold text-gray-700">Last 24 Hours</p>

          {/* BP chart */}
          {chartData.some((d) => d.systolic !== null) && (
            <ChartCard title="Blood Pressure (mmHg)">
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#9ca3af" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} width={36} domain={[60, 160]} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
                  <ReferenceLine y={140} stroke="#ef4444" strokeDasharray="4 2" />
                  <ReferenceLine y={90}  stroke="#f59e0b" strokeDasharray="4 2" />
                  <Line type="monotone" dataKey="systolic"  stroke="#ef4444" dot={false} strokeWidth={2} name="Systolic" />
                  <Line type="monotone" dataKey="diastolic" stroke="#f97316" dot={false} strokeWidth={2} name="Diastolic" />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          )}

          {/* Temperature chart */}
          {chartData.some((d) => d.temperature !== null) && (
            <ChartCard title="Temperature (°C)">
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#9ca3af" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} width={36} domain={[35, 40]} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
                  <ReferenceLine y={38.5} stroke="#ef4444" strokeDasharray="4 2" />
                  <ReferenceLine y={36}   stroke="#f59e0b" strokeDasharray="4 2" />
                  <Line type="monotone" dataKey="temperature" stroke="#f59e0b" dot={false} strokeWidth={2} name="Temp" />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          )}

          {/* Pulse chart */}
          {chartData.some((d) => d.pulse !== null) && (
            <ChartCard title="Pulse (bpm)">
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#9ca3af" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} width={36} domain={[40, 140]} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
                  <ReferenceLine y={100} stroke="#ef4444" strokeDasharray="4 2" />
                  <ReferenceLine y={60}  stroke="#f59e0b" strokeDasharray="4 2" />
                  <Line type="monotone" dataKey="pulse" stroke="#ec4899" dot={false} strokeWidth={2} name="Pulse" />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          )}
        </div>
      )}

      {/* History table */}
      {records.filter((r) => r.vitals).length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <p className="text-sm font-semibold text-gray-700">Vitals History</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50 text-xs text-gray-400 uppercase tracking-wide">
                  <th className="text-left px-5 py-3 font-semibold">Time</th>
                  <th className="text-left px-5 py-3 font-semibold">BP</th>
                  <th className="text-left px-5 py-3 font-semibold">Temp</th>
                  <th className="text-left px-5 py-3 font-semibold">Pulse</th>
                  <th className="text-left px-5 py-3 font-semibold">SpO₂</th>
                  <th className="text-left px-5 py-3 font-semibold">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {records.filter((r) => r.vitals).slice(0, 20).map((r) => (
                  <tr key={r._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">
                      {format(parseISO(r.createdAt), "dd MMM, HH:mm")}
                    </td>
                    <td className="px-5 py-3 font-medium text-gray-900">{r.vitals?.bp ?? "—"}</td>
                    <td className="px-5 py-3 text-gray-700">{r.vitals?.temperature != null ? `${r.vitals.temperature}°C` : "—"}</td>
                    <td className="px-5 py-3 text-gray-700">{r.vitals?.pulse != null ? `${r.vitals.pulse} bpm` : "—"}</td>
                    <td className="px-5 py-3 text-gray-700">{r.vitals?.spo2 != null ? `${r.vitals.spo2}%` : "—"}</td>
                    <td className="px-5 py-3 text-gray-700">{r.vitals?.weight != null ? `${r.vitals.weight} kg` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function VitalCard({
  icon, label, value, unit, color,
}: {
  icon: React.ReactNode; label: string; value: string; unit: string; color: string;
}) {
  const colors: Record<string, string> = {
    red:    "bg-red-50 text-red-500",
    orange: "bg-orange-50 text-orange-500",
    pink:   "bg-pink-50 text-pink-500",
    blue:   "bg-blue-50 text-blue-500",
    teal:   "bg-teal-50 text-teal-500",
  };
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${colors[color]}`}>
        {icon}
      </div>
      <p className="text-lg font-bold text-gray-900">
        {value}{unit && value !== "—" ? <span className="text-xs font-normal text-gray-400 ml-0.5">{unit}</span> : ""}
      </p>
      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4">
      <p className="text-xs font-semibold text-gray-500 mb-3">{title}</p>
      {children}
    </div>
  );
}

function Field({
  label, placeholder, value, onChange, type = "text",
}: {
  label: string; placeholder: string; value: string;
  onChange: (v: string) => void; type?: string;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}
