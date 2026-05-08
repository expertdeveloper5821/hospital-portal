"use client";

import { useCallback, useEffect, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import {
  Search, Filter, ChevronDown, ChevronUp, Loader2, AlertTriangle,
  CheckCircle2, AlertOctagon, FlaskConical, Eye,
} from "lucide-react";

interface LabTestRow {
  _id: string;
  testName: string;
  priority: string;
  status: string;
  resultFlag: string | null;
  resultValues: { parameter: string; value: string; unit: string; referenceRange: string; flag?: string }[];
  notes: string;
  reportUrl: string | null;
  createdAt: string;
  patient: { name: string; age: number | null; bloodGroup: string | null };
  doctor: { name: string };
}

const FLAG_COLORS: Record<string, string> = {
  NORMAL:   "bg-green-100 text-green-700",
  ABNORMAL: "bg-orange-100 text-orange-700",
  CRITICAL: "bg-red-100 text-red-700",
};
const FLAG_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  NORMAL:   CheckCircle2,
  ABNORMAL: AlertTriangle,
  CRITICAL: AlertOctagon,
};

export default function LabHistory() {
  const [tests, setTests]     = useState<LabTestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [search, setSearch]   = useState("");
  const [flagFilter, setFlagFilter] = useState("");
  const [from, setFrom]       = useState(() => format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [to, setTo]           = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/lab/tests?status=COMPLETED");
      if (!res.ok) throw new Error();
      setTests(await res.json());
    } catch {
      setError("Could not load history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = tests.filter((t) => {
    const createdAt = parseISO(t.createdAt);
    if (from && createdAt < new Date(from)) return false;
    if (to   && createdAt > new Date(to + "T23:59:59")) return false;
    if (flagFilter && t.resultFlag !== flagFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!t.patient.name.toLowerCase().includes(q) && !t.testName.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  function toggle(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Test History</h1>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-gray-500 mb-1">Search</label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Patient or test name…"
              className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Result Flag</label>
          <select value={flagFilter} onChange={(e) => setFlagFilter(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Flags</option>
            <option value="NORMAL">Normal</option>
            <option value="ABNORMAL">Abnormal</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none" />
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FlaskConical className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No completed tests found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const isOpen = !!expanded[t._id];
            const FlagIcon = t.resultFlag ? (FLAG_ICONS[t.resultFlag] ?? CheckCircle2) : null;

            return (
              <div key={t._id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                <button
                  onClick={() => toggle(t._id)}
                  className="w-full flex items-center gap-4 px-5 py-3.5 text-left hover:bg-gray-50 transition-colors"
                >
                  {/* Test + patient */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{t.testName}</p>
                    <p className="text-xs text-gray-400 truncate">
                      {t.patient.name}
                      {t.patient.age ? ` · ${t.patient.age} yrs` : ""}
                      {t.patient.bloodGroup ? ` · ${t.patient.bloodGroup}` : ""}
                      {" · "} Dr. {t.doctor.name}
                    </p>
                  </div>

                  {/* Date */}
                  <span className="text-xs text-gray-400 shrink-0">
                    {format(parseISO(t.createdAt), "dd MMM yyyy")}
                  </span>

                  {/* Priority */}
                  {t.priority === "URGENT" && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700 shrink-0">URGENT</span>
                  )}

                  {/* Flag */}
                  {t.resultFlag && FlagIcon && (
                    <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 ${FLAG_COLORS[t.resultFlag] ?? ""}`}>
                      <FlagIcon className="w-3 h-3" /> {t.resultFlag}
                    </span>
                  )}

                  {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100 px-5 pb-4 pt-3 space-y-3">
                    {t.resultValues.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-400 border-b border-gray-100">
                              <th className="text-left pb-1.5 font-medium pr-4">Parameter</th>
                              <th className="text-left pb-1.5 font-medium pr-4">Value</th>
                              <th className="text-left pb-1.5 font-medium pr-4">Unit</th>
                              <th className="text-left pb-1.5 font-medium pr-4">Reference</th>
                              <th className="text-left pb-1.5 font-medium">Flag</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {t.resultValues.map((rv, i) => (
                              <tr key={i}>
                                <td className="py-1.5 pr-4 text-gray-700 font-medium">{rv.parameter}</td>
                                <td className={`py-1.5 pr-4 font-semibold ${rv.flag && rv.flag !== "normal" ? "text-amber-700" : "text-gray-900"}`}>{rv.value}</td>
                                <td className="py-1.5 pr-4 text-gray-500">{rv.unit}</td>
                                <td className="py-1.5 pr-4 text-gray-400">{rv.referenceRange}</td>
                                <td className="py-1.5">
                                  {rv.flag === "low"  && <span className="text-amber-600 font-semibold text-xs">↓L</span>}
                                  {rv.flag === "high" && <span className="text-amber-600 font-semibold text-xs">↑H</span>}
                                  {rv.flag === "normal" && <span className="text-green-500 text-xs">✓</span>}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic">No result values recorded.</p>
                    )}

                    {t.notes && (
                      <p className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                        <span className="font-medium">Notes:</span> {t.notes}
                      </p>
                    )}

                    {t.reportUrl && !t.reportUrl.startsWith("data:") && (
                      <a href={t.reportUrl} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                        <Eye className="w-3.5 h-3.5" /> View Report
                      </a>
                    )}
                    {t.reportUrl && t.reportUrl.startsWith("data:") && (
                      <a href={t.reportUrl} download={`${t.testName}-report`}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                        <Eye className="w-3.5 h-3.5" /> Download Report
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-gray-400 mt-3 text-right">{filtered.length} result{filtered.length !== 1 ? "s" : ""}</p>
    </div>
  );
}
