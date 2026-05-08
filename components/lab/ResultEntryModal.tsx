"use client";

import { useEffect, useRef, useState } from "react";
import {
  X, Save, Upload, Loader2, AlertOctagon, CheckCircle2, Flag,
  AlertTriangle, Info,
} from "lucide-react";

interface CatalogParam {
  name: string;
  unit: string;
  referenceRange: string;
  min?: number;
  max?: number;
}

interface CatalogEntry {
  _id: string;
  testName: string;
  parameters: CatalogParam[];
}

interface LabTestRow {
  _id: string;
  testName: string;
  resultValues: { parameter: string; value: string; unit: string; referenceRange: string; flag?: string }[];
  resultFlag: string | null;
  notes: string;
  reportUrl: string | null;
  patient: { name: string; age: number | null; bloodGroup: string | null };
  doctor: { name: string };
}

interface Props {
  test: LabTestRow;
  onClose: () => void;
  onSaved: (updated: Partial<LabTestRow>) => void;
}

type OverallFlag = "NORMAL" | "ABNORMAL" | "CRITICAL";

const FLAG_STYLES: Record<OverallFlag, string> = {
  NORMAL:   "border-green-400 bg-green-50 text-green-700",
  ABNORMAL: "border-amber-400 bg-amber-50 text-amber-700",
  CRITICAL: "border-red-500 bg-red-50 text-red-700",
};

function parseRange(range: string): { min?: number; max?: number } {
  const m = range.match(/([\d.]+)\s*[-–]\s*([\d.]+)/);
  if (m) return { min: parseFloat(m[1]), max: parseFloat(m[2]) };
  const lt = range.match(/[<≤]\s*([\d.]+)/);
  if (lt) return { max: parseFloat(lt[1]) };
  const gt = range.match(/[>≥]\s*([\d.]+)/);
  if (gt) return { min: parseFloat(gt[1]) };
  return {};
}

function detectParamFlag(value: string, param: CatalogParam): "low" | "high" | "normal" | null {
  const num = parseFloat(value);
  if (isNaN(num)) return null;
  const { min: pMin, max: pMax } = param.min !== undefined || param.max !== undefined
    ? { min: param.min, max: param.max }
    : parseRange(param.referenceRange);
  if (pMin !== undefined && num < pMin) return "low";
  if (pMax !== undefined && num > pMax) return "high";
  if (pMin !== undefined || pMax !== undefined) return "normal";
  return null;
}

export default function ResultEntryModal({ test, onClose, onSaved }: Props) {
  const [catalog, setCatalog]         = useState<CatalogEntry | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  // Per-parameter values
  const [values, setValues]           = useState<Record<string, string>>({});

  // Overall
  const [flag, setFlag]               = useState<OverallFlag>((test.resultFlag as OverallFlag) ?? "NORMAL");
  const [notes, setNotes]             = useState(test.notes ?? "");
  const [reportUrl, setReportUrl]     = useState(test.reportUrl ?? "");
  const [uploading, setUploading]     = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Pre-fill existing result values
  useEffect(() => {
    const init: Record<string, string> = {};
    for (const rv of test.resultValues) {
      init[rv.parameter] = rv.value;
    }
    setValues(init);
  }, [test]);

  // Load catalog
  useEffect(() => {
    fetch("/api/lab/catalog")
      .then((r) => r.ok ? r.json() : [])
      .then((list: CatalogEntry[]) => {
        const entry = list.find((c) => c.testName.toLowerCase() === test.testName.toLowerCase());
        setCatalog(entry ?? null);
      })
      .catch(() => setCatalog(null))
      .finally(() => setCatalogLoading(false));
  }, [test.testName]);

  // Auto-derive overall flag from param flags
  useEffect(() => {
    if (!catalog) return;
    let worstFlag: OverallFlag = "NORMAL";
    for (const param of catalog.parameters) {
      const f = detectParamFlag(values[param.name] ?? "", param);
      if (f === "high" || f === "low") {
        // Check if critical (>2x or <0.5x reference)
        const num = parseFloat(values[param.name] ?? "");
        const { min: pMin, max: pMax } = param.min !== undefined || param.max !== undefined
          ? { min: param.min, max: param.max }
          : parseRange(param.referenceRange);
        let isCrit = false;
        if (pMax !== undefined && num > pMax * 2)     isCrit = true;
        if (pMin !== undefined && pMin > 0 && num < pMin * 0.5) isCrit = true;
        if (isCrit) { worstFlag = "CRITICAL"; break; }
        worstFlag = "ABNORMAL";
      }
    }
    setFlag(worstFlag);
  }, [values, catalog]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("File must be under 5 MB"); return; }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => { setReportUrl(reader.result as string); setUploading(false); };
    reader.onerror = () => { setError("File read failed"); setUploading(false); };
    reader.readAsDataURL(file);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const resultValues = catalog
        ? catalog.parameters.map((p) => ({
            parameter:      p.name,
            value:          values[p.name] ?? "",
            unit:           p.unit,
            referenceRange: p.referenceRange,
            flag:           detectParamFlag(values[p.name] ?? "", p) ?? undefined,
          }))
        : values["__generic__"]
          ? [{ parameter: "Result", value: values["__generic__"], unit: "", referenceRange: "" }]
          : [];

      const res = await fetch(`/api/lab/tests/${test._id}/result`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resultValues, resultFlag: flag, reportUrl: reportUrl || undefined, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      onSaved(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-semibold text-gray-900">{test.testName}</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {test.patient.name}{test.patient.age ? ` · ${test.patient.age} yrs` : ""}
              {test.patient.bloodGroup ? ` · ${test.patient.bloodGroup}` : ""}
              {" · "} Dr. {test.doctor.name}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {/* Result parameters */}
          {catalogLoading ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
          ) : catalog ? (
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Parameters</h3>
              <div className="space-y-2">
                {/* Table header */}
                <div className="grid grid-cols-12 gap-2 text-xs text-gray-400 font-medium px-1">
                  <span className="col-span-4">Parameter</span>
                  <span className="col-span-3">Value</span>
                  <span className="col-span-2">Unit</span>
                  <span className="col-span-2">Reference</span>
                  <span className="col-span-1">Flag</span>
                </div>
                {catalog.parameters.map((param) => {
                  const val   = values[param.name] ?? "";
                  const pflag = detectParamFlag(val, param);
                  return (
                    <div key={param.name} className={`grid grid-cols-12 gap-2 items-center px-2 py-1.5 rounded-lg ${pflag === "low" || pflag === "high" ? "bg-amber-50" : ""}`}>
                      <span className="col-span-4 text-sm text-gray-700 font-medium">{param.name}</span>
                      <div className="col-span-3">
                        <input
                          type="number"
                          step="any"
                          value={val}
                          onChange={(e) => setValues((prev) => ({ ...prev, [param.name]: e.target.value }))}
                          placeholder="—"
                          className={`w-full text-sm border rounded-lg px-2 py-1 focus:outline-none focus:ring-1 ${
                            pflag === "low" || pflag === "high"
                              ? "border-amber-300 focus:ring-amber-400"
                              : "border-gray-200 focus:ring-blue-400"
                          }`}
                        />
                      </div>
                      <span className="col-span-2 text-xs text-gray-500">{param.unit}</span>
                      <span className="col-span-2 text-xs text-gray-400">{param.referenceRange}</span>
                      <div className="col-span-1 text-center">
                        {pflag === "low"  && <span className="text-xs font-semibold text-amber-600">↓L</span>}
                        {pflag === "high" && <span className="text-xs font-semibold text-amber-600">↑H</span>}
                        {pflag === "normal" && <span className="text-xs text-green-500">✓</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-2">
                <Info className="w-3.5 h-3.5" /> No catalog entry found for "{test.testName}". Enter a generic result.
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Result Value</label>
                <input
                  value={values["__generic__"] ?? ""}
                  onChange={(e) => setValues({ __generic__: e.target.value })}
                  placeholder="Enter result…"
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* Overall flag */}
          <div>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Overall Result Flag</h3>
            <div className="flex gap-2">
              {(["NORMAL","ABNORMAL","CRITICAL"] as OverallFlag[]).map((f) => (
                <button key={f} onClick={() => setFlag(f)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-sm font-medium transition-colors ${flag === f ? FLAG_STYLES[f] : "border-gray-200 text-gray-400 hover:bg-gray-50"}`}>
                  {f === "NORMAL"   && <CheckCircle2 className="w-4 h-4" />}
                  {f === "ABNORMAL" && <AlertTriangle className="w-4 h-4" />}
                  {f === "CRITICAL" && <AlertOctagon  className="w-4 h-4" />}
                  {f}
                </button>
              ))}
            </div>
            {flag === "CRITICAL" && (
              <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                <AlertOctagon className="w-3.5 h-3.5" /> Ordering doctor will be notified immediately.
              </p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional observations…"
              rows={3}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Report upload */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Report File</label>
            {reportUrl && reportUrl.startsWith("data:") ? (
              <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                File attached ({Math.round(reportUrl.length * 0.75 / 1024)} KB)
                <button onClick={() => setReportUrl("")} className="ml-auto text-gray-400 hover:text-red-500">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : reportUrl ? (
              <div className="flex items-center gap-2 text-xs text-blue-700 bg-blue-50 rounded-lg px-3 py-2">
                Report URL: <span className="truncate max-w-xs">{reportUrl}</span>
                <button onClick={() => setReportUrl("")} className="ml-auto text-gray-400 hover:text-red-500">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className={`inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg cursor-pointer border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors ${uploading ? "opacity-50 cursor-not-allowed" : ""}`}>
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                {uploading ? "Uploading…" : "Attach Report"}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,image/*"
                  disabled={uploading}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-between items-center">
          <button onClick={onClose} className="text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
            Cancel
          </button>
          <button onClick={save} disabled={saving}
            className={`flex items-center gap-2 text-sm px-5 py-2 rounded-lg font-medium text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${flag === "CRITICAL" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving…" : "Save Results"}
          </button>
        </div>
      </div>
    </div>
  );
}
