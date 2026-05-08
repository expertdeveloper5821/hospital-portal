"use client";

import { useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Loader2, ChevronDown, ChevronUp, Printer, ExternalLink,
  FileText, Pill, FlaskConical, Paperclip, Star,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

interface MedRecord {
  _id: string;
  vitals: { bp?: string; temperature?: number; pulse?: number; spo2?: number; weight?: number } | null;
  diagnosis: string | null; notes: string | null;
  attachments: { name: string; url: string; type: string }[];
  appointmentId: string | null;
  doctor: { name: string; photo: string | null };
  createdAt: string;
}

interface Prescription {
  _id: string; diagnosis: string; icdCode: string | null;
  specialInstructions: string | null; pharmacyStatus: string;
  doctorName: string; dispensedAt: string | null;
  medicines: { name: string; dosage: string; frequency: string; duration: string; instructions: string }[];
  createdAt: string;
}

interface LabTest {
  _id: string; testName: string; status: string; priority: string;
  resultFlag: string | null; doctorName: string; reportUrl: string | null;
  resultValues: { parameter: string; value: string; unit?: string; referenceRange?: string }[];
  notes: string | null; createdAt: string;
}

const FLAG_STYLE: Record<string, string> = {
  NORMAL:   "bg-green-100 text-green-700",
  ABNORMAL: "bg-amber-100 text-amber-700",
  CRITICAL: "bg-red-100 text-red-700",
};

const TABS = [
  { id: "visits",        label: "Visits",        Icon: FileText },
  { id: "prescriptions", label: "Prescriptions", Icon: Pill },
  { id: "labs",          label: "Lab Reports",   Icon: FlaskConical },
  { id: "documents",     label: "Documents",     Icon: Paperclip },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ── Main component ────────────────────────────────────────────────────────────

export default function RecordsClient() {
  const [tab, setTab]                 = useState<TabId>("visits");
  const [records, setRecords]         = useState<MedRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [labs, setLabs]               = useState<LabTest[]>([]);
  const [loading, setLoading]         = useState<Partial<Record<TabId, boolean>>>({ visits: true });
  const loaded = useRef<Set<TabId>>(new Set());

  function setLoad(t: TabId, v: boolean) {
    setLoading((p) => ({ ...p, [t]: v }));
  }

  useEffect(() => {
    fetch("/api/patient/records")
      .then((r) => r.ok ? r.json() : [])
      .then(setRecords)
      .finally(() => setLoad("visits", false));
    loaded.current.add("visits");
    loaded.current.add("documents");
  }, []);

  function switchTab(t: TabId) {
    setTab(t);
    if (loaded.current.has(t)) return;
    loaded.current.add(t);

    if (t === "prescriptions") {
      setLoad("prescriptions", true);
      fetch("/api/patient/prescriptions")
        .then((r) => r.ok ? r.json() : [])
        .then(setPrescriptions)
        .finally(() => setLoad("prescriptions", false));
    }
    if (t === "labs") {
      setLoad("labs", true);
      fetch("/api/patient/labs")
        .then((r) => r.ok ? r.json() : [])
        .then(setLabs)
        .finally(() => setLoad("labs", false));
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <h1 className="text-xl font-bold text-gray-900">My Records</h1>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-gray-100 pb-0">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => switchTab(id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-t-xl transition-colors border-b-2 -mb-px ${
              tab === id
                ? "border-blue-600 text-blue-600 bg-white"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "visits"        && <VisitsTab records={records} loading={!!loading.visits} />}
      {tab === "prescriptions" && <PrescriptionsTab prescriptions={prescriptions} loading={!!loading.prescriptions} />}
      {tab === "labs"          && <LabsTab labs={labs} loading={!!loading.labs} />}
      {tab === "documents"     && <DocumentsTab records={records} loading={!!loading.documents} />}
    </div>
  );
}

// ── Visits Tab ────────────────────────────────────────────────────────────────

function VisitsTab({ records, loading }: { records: MedRecord[]; loading: boolean }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  if (loading) return <Spin />;
  if (!records.length) return <Empty msg="No medical records found" />;

  const visits = records.filter((r) => r.diagnosis || r.notes);

  if (!visits.length) return <Empty msg="No visit records found" />;

  function toggle(id: string) {
    setExpanded((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  return (
    <div className="space-y-3">
      {visits.map((r) => {
        const open = expanded.has(r._id);
        return (
          <div key={r._id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggle(r._id)}
              className="w-full flex items-start gap-4 px-5 py-4 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0 text-blue-600 text-sm font-bold mt-0.5">
                {r.doctor.name.split(" ").pop()?.charAt(0) ?? "D"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm">Dr. {r.doctor.name}</p>
                <p className="text-xs text-gray-400">{format(parseISO(r.createdAt), "dd MMM yyyy")}</p>
                {r.diagnosis && <p className="text-xs text-gray-600 mt-1 truncate">{r.diagnosis}</p>}
              </div>
              {open ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0 mt-1" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0 mt-1" />}
            </button>

            {open && (
              <div className="px-5 pb-5 border-t border-gray-50 pt-4 space-y-3">
                {r.diagnosis && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Diagnosis</p>
                    <p className="text-sm text-gray-900">{r.diagnosis}</p>
                  </div>
                )}
                {r.vitals && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Vitals</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {r.vitals.bp          && <span className="bg-gray-100 px-2 py-0.5 rounded-full">BP {r.vitals.bp}</span>}
                      {r.vitals.temperature !== undefined && <span className="bg-gray-100 px-2 py-0.5 rounded-full">Temp {r.vitals.temperature}°C</span>}
                      {r.vitals.pulse       !== undefined && <span className="bg-gray-100 px-2 py-0.5 rounded-full">Pulse {r.vitals.pulse} bpm</span>}
                      {r.vitals.spo2        !== undefined && <span className="bg-gray-100 px-2 py-0.5 rounded-full">SpO₂ {r.vitals.spo2}%</span>}
                      {r.vitals.weight      !== undefined && <span className="bg-gray-100 px-2 py-0.5 rounded-full">{r.vitals.weight} kg</span>}
                    </div>
                  </div>
                )}
                {r.notes && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Doctor's Notes</p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{r.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Prescriptions Tab ─────────────────────────────────────────────────────────

function PrescriptionsTab({ prescriptions, loading }: { prescriptions: Prescription[]; loading: boolean }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [rating, setRating]     = useState<{ prescriptionId: string; value: number } | null>(null);

  if (loading) return <Spin />;
  if (!prescriptions.length) return <Empty msg="No prescriptions found" />;

  function toggle(id: string) {
    setExpanded((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  function printPrescription(p: Prescription) {
    const html = `<!DOCTYPE html><html><head><title>Prescription</title>
<style>body{font-family:sans-serif;padding:32px;max-width:600px;margin:0 auto}
h2{margin:0 0 4px}p{margin:4px 0;font-size:14px}
table{width:100%;border-collapse:collapse;margin-top:12px}
th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:13px}
th{background:#f5f5f5}</style></head><body>
<h2>Prescription</h2>
<p>Dr. ${p.doctorName} &nbsp;|&nbsp; ${format(parseISO(p.createdAt), "dd MMM yyyy")}</p>
<p><strong>Diagnosis:</strong> ${p.diagnosis}${p.icdCode ? ` (${p.icdCode})` : ""}</p>
${p.specialInstructions ? `<p><strong>Instructions:</strong> ${p.specialInstructions}</p>` : ""}
<table><thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>
<tbody>${p.medicines.map((m) => `<tr><td>${m.name}</td><td>${m.dosage}</td><td>${m.frequency}</td><td>${m.duration}</td><td>${m.instructions || "—"}</td></tr>`).join("")}</tbody>
</table></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  }

  return (
    <div className="space-y-3">
      {prescriptions.map((p) => {
        const open = expanded.has(p._id);
        return (
          <div key={p._id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
            <div className="flex items-start gap-3 px-5 py-4">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm">{p.diagnosis}</p>
                <p className="text-xs text-gray-400">Dr. {p.doctorName} · {format(parseISO(p.createdAt), "dd MMM yyyy")}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  p.pharmacyStatus === "FULFILLED" ? "bg-green-100 text-green-700" :
                  p.pharmacyStatus === "PARTIAL"   ? "bg-amber-100 text-amber-700" :
                                                     "bg-gray-100 text-gray-500"
                }`}>{p.pharmacyStatus}</span>
                <button
                  onClick={() => printPrescription(p)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
                  title="Print"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button onClick={() => toggle(p._id)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100">
                  {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {open && (
              <div className="border-t border-gray-50 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-400 uppercase tracking-wide">
                      <th className="text-left px-5 py-2">Medicine</th>
                      <th className="text-left px-4 py-2">Dosage</th>
                      <th className="text-left px-4 py-2">Frequency</th>
                      <th className="text-left px-4 py-2">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {p.medicines.map((m) => (
                      <tr key={m.name} className="hover:bg-gray-50">
                        <td className="px-5 py-2.5 font-medium text-gray-900">{m.name}</td>
                        <td className="px-4 py-2.5 text-gray-600">{m.dosage}</td>
                        <td className="px-4 py-2.5 text-gray-600">{m.frequency}</td>
                        <td className="px-4 py-2.5 text-gray-600">{m.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {p.specialInstructions && (
                  <p className="px-5 py-3 text-xs text-gray-500 border-t border-gray-50">
                    📋 {p.specialInstructions}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
      {rating && <span className="hidden">{rating.prescriptionId}</span>}
    </div>
  );
}

// ── Labs Tab ──────────────────────────────────────────────────────────────────

function LabsTab({ labs, loading }: { labs: LabTest[]; loading: boolean }) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  if (loading) return <Spin />;
  if (!labs.length) return <Empty msg="No lab tests found" />;

  function toggle(id: string) {
    setExpanded((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  return (
    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-50 text-xs text-gray-400 uppercase tracking-wide">
            <th className="text-left px-5 py-3">Test</th>
            <th className="text-left px-5 py-3">Doctor</th>
            <th className="text-left px-5 py-3">Date</th>
            <th className="text-left px-5 py-3">Status</th>
            <th className="text-left px-5 py-3">Result</th>
            <th className="px-5 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {labs.map((l) => (
            <>
              <tr key={l._id} className="hover:bg-gray-50">
                <td className="px-5 py-3">
                  <p className="font-medium text-gray-900">{l.testName}</p>
                  {l.priority === "URGENT" && (
                    <span className="text-xs text-red-600 font-medium">URGENT</span>
                  )}
                </td>
                <td className="px-5 py-3 text-gray-600">Dr. {l.doctorName}</td>
                <td className="px-5 py-3 text-gray-500 text-xs">{format(parseISO(l.createdAt), "dd MMM yyyy")}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    l.status === "COMPLETED"  ? "bg-green-100 text-green-700" :
                    l.status === "PROCESSING" ? "bg-blue-100 text-blue-700" :
                                               "bg-gray-100 text-gray-500"
                  }`}>{l.status}</span>
                </td>
                <td className="px-5 py-3">
                  {l.resultFlag
                    ? <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${FLAG_STYLE[l.resultFlag] ?? ""}`}>{l.resultFlag}</span>
                    : <span className="text-xs text-gray-400">Pending</span>}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    {l.reportUrl && (
                      <a href={l.reportUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-0.5">
                        View <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {l.resultValues.length > 0 && (
                      <button onClick={() => toggle(l._id)} className="text-xs text-gray-500 hover:text-gray-700">
                        {expanded.has(l._id) ? "Hide" : "Details"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
              {expanded.has(l._id) && l.resultValues.length > 0 && (
                <tr key={`${l._id}-detail`}>
                  <td colSpan={6} className="px-5 py-3 bg-gray-50">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-gray-400 uppercase tracking-wide border-b border-gray-200">
                          <th className="text-left py-1.5">Parameter</th>
                          <th className="text-left py-1.5">Value</th>
                          <th className="text-left py-1.5">Unit</th>
                          <th className="text-left py-1.5">Reference Range</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {l.resultValues.map((v) => (
                          <tr key={v.parameter}>
                            <td className="py-1.5 text-gray-700 font-medium">{v.parameter}</td>
                            <td className="py-1.5 text-gray-900 font-semibold">{v.value}</td>
                            <td className="py-1.5 text-gray-500">{v.unit ?? "—"}</td>
                            <td className="py-1.5 text-gray-500">{v.referenceRange ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {l.notes && <p className="mt-2 text-xs text-gray-500">Notes: {l.notes}</p>}
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Documents Tab ─────────────────────────────────────────────────────────────

function DocumentsTab({ records, loading }: { records: MedRecord[]; loading: boolean }) {
  const docs = records.flatMap((r) => r.attachments.map((a) => ({ ...a, date: r.createdAt, doctor: r.doctor.name })));

  if (loading) return <Spin />;
  if (!docs.length) return <Empty msg="No documents found" />;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {docs.map((d, i) => (
        <a
          key={i}
          href={d.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 p-4 bg-white border border-gray-100 rounded-xl hover:shadow-sm transition-shadow text-center"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
            <Paperclip className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-xs font-medium text-gray-900 truncate w-full">{d.name}</p>
          <p className="text-xs text-gray-400">Dr. {d.doctor}</p>
          <p className="text-xs text-gray-300">{format(parseISO(d.date), "dd MMM yyyy")}</p>
        </a>
      ))}
    </div>
  );
}

// ── Shared micro-components ───────────────────────────────────────────────────

function Spin() {
  return <div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>;
}

function Empty({ msg }: { msg: string }) {
  return <p className="text-center text-sm text-gray-400 py-12">{msg}</p>;
}

// Silence unused import warning
const _Star = Star;
void _Star;
