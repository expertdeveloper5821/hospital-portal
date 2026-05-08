"use client";

import { useCallback, useEffect, useState } from "react";
import { format, parseISO, isToday } from "date-fns";
import {
  FlaskConical, Zap, Timer, CheckCircle2, AlertOctagon,
  RefreshCw, ChevronDown, Loader2, Edit3,
} from "lucide-react";
import ResultEntryModal from "./ResultEntryModal";

interface LabTestRow {
  _id: string;
  testName: string;
  priority: string;
  status: string;
  resultFlag: string | null;
  resultValues: { parameter: string; value: string; unit: string; referenceRange: string; flag?: string }[];
  reportUrl: string | null;
  notes: string;
  createdAt: string;
  patient: { _id?: string; name: string; age: number | null; bloodGroup: string | null };
  doctor: { _id?: string; name: string };
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:    "bg-amber-100 text-amber-700",
  PROCESSING: "bg-blue-100 text-blue-700",
  COMPLETED:  "bg-green-100 text-green-700",
};

const FLAG_COLORS: Record<string, string> = {
  NORMAL:   "bg-green-100 text-green-700",
  ABNORMAL: "bg-orange-100 text-orange-700",
  CRITICAL: "bg-red-100 text-red-700",
};

const NEXT_STATUS: Record<string, string> = {
  PENDING:    "PROCESSING",
  PROCESSING: "COMPLETED",
};

export default function LabDashboardClient() {
  const [tests, setTests]             = useState<LabTestRow[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(""); // "" = all
  const [urgentFirst, setUrgentFirst] = useState(true);
  const [selectedTest, setSelectedTest] = useState<LabTestRow | null>(null);
  const [advancing, setAdvancing]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/lab/tests?${params}`);
      if (!res.ok) throw new Error();
      const data: LabTestRow[] = await res.json();
      if (urgentFirst) {
        data.sort((a, b) => {
          if (a.priority === b.priority) return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          return a.priority === "URGENT" ? -1 : 1;
        });
      }
      setTests(data);
    } catch {
      setError("Could not load tests.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, urgentFirst]);

  useEffect(() => { load(); }, [load]);

  async function advanceStatus(test: LabTestRow) {
    const next = NEXT_STATUS[test.status];
    if (!next) return;
    setAdvancing(test._id);
    try {
      const res = await fetch(`/api/lab/tests/${test._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) return;
      setTests((prev) => prev.map((t) => t._id === test._id ? { ...t, status: next } : t));
    } finally {
      setAdvancing(null);
    }
  }

  function handleResultSaved(updated: Partial<LabTestRow>) {
    setTests((prev) =>
      prev.map((t) => t._id === selectedTest?._id ? { ...t, ...updated } : t)
    );
    setSelectedTest(null);
  }

  // Stats
  const pending       = tests.filter((t) => t.status === "PENDING").length;
  const processing    = tests.filter((t) => t.status === "PROCESSING").length;
  const completedToday = tests.filter((t) => t.status === "COMPLETED" && isToday(parseISO(t.createdAt))).length;
  const critical      = tests.filter((t) => t.resultFlag === "CRITICAL").length;

  const STATUS_TABS = ["", "PENDING", "PROCESSING", "COMPLETED"];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Lab Queue</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setUrgentFirst((v) => !v)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${urgentFirst ? "border-red-300 bg-red-50 text-red-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
          >
            <Zap className="w-3.5 h-3.5" /> URGENT first
          </button>
          <button onClick={load} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <StatCard label="Pending"         value={pending}       color="amber"  Icon={Timer}        />
        <StatCard label="Processing"      value={processing}    color="blue"   Icon={FlaskConical} />
        <StatCard label="Completed Today" value={completedToday} color="green" Icon={CheckCircle2} />
        <StatCard label="Critical"        value={critical}      color="red"    Icon={AlertOctagon} />
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-5 bg-gray-100 rounded-xl p-1 w-fit">
        {STATUS_TABS.map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${statusFilter === s ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}>
            {s || "All"}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      {loading && !tests.length ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
      ) : tests.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FlaskConical className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No tests in queue.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tests.map((test) => (
            <TestCard
              key={test._id}
              test={test}
              advancing={advancing === test._id}
              onAdvance={() => advanceStatus(test)}
              onEnterResults={() => setSelectedTest(test)}
            />
          ))}
        </div>
      )}

      {selectedTest && (
        <ResultEntryModal
          test={selectedTest}
          onClose={() => setSelectedTest(null)}
          onSaved={handleResultSaved}
        />
      )}
    </div>
  );
}

// ── Test Card ────────────────────────────────────────────────────────────────

function TestCard({
  test, advancing, onAdvance, onEnterResults,
}: {
  test: LabTestRow;
  advancing: boolean;
  onAdvance: () => void;
  onEnterResults: () => void;
}) {
  const nextStatus = NEXT_STATUS[test.status];

  return (
    <div className={`bg-white border rounded-2xl p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow ${test.priority === "URGENT" ? "border-red-200" : "border-gray-100"}`}>
      {/* Row 1: Test name + priority */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm">{test.testName}</p>
          <p className="text-xs text-gray-400 mt-0.5">Ordered by Dr. {test.doctor.name}</p>
        </div>
        {test.priority === "URGENT" && (
          <span className="shrink-0 flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
            <Zap className="w-3 h-3" /> URGENT
          </span>
        )}
      </div>

      {/* Row 2: Patient info */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-xs shrink-0">
          {test.patient.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-800">{test.patient.name}</p>
          <p className="text-xs text-gray-400">
            {test.patient.age ? `${test.patient.age} yrs` : ""}
            {test.patient.bloodGroup ? ` · ${test.patient.bloodGroup}` : ""}
          </p>
        </div>
      </div>

      {/* Row 3: Timestamp + result flag */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Timer className="w-3.5 h-3.5" />
        {format(parseISO(test.createdAt), "dd MMM, HH:mm")}
        {test.resultFlag && (
          <span className={`ml-auto px-2 py-0.5 rounded-full text-xs font-medium ${FLAG_COLORS[test.resultFlag] ?? "bg-gray-100"}`}>
            {test.resultFlag}
          </span>
        )}
      </div>

      {/* Row 4: Status + actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-gray-50">
        {/* Status badge + advance button */}
        <div className="flex items-center gap-1">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[test.status] ?? "bg-gray-100"}`}>
            {test.status}
          </span>
          {nextStatus && (
            <button
              onClick={onAdvance}
              disabled={advancing}
              title={`Mark as ${nextStatus}`}
              className="flex items-center gap-0.5 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 disabled:opacity-50 transition-colors"
            >
              {advancing
                ? <Loader2 className="w-3 h-3 animate-spin" />
                : <ChevronDown className="w-3 h-3" />}
              {nextStatus.toLowerCase()}
            </button>
          )}
        </div>

        {/* Enter Results button */}
        {test.status !== "COMPLETED" ? (
          <button
            onClick={onEnterResults}
            className="ml-auto flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
          >
            <Edit3 className="w-3 h-3" /> Enter Results
          </button>
        ) : (
          <button
            onClick={onEnterResults}
            className="ml-auto flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <Edit3 className="w-3 h-3" /> Edit Results
          </button>
        )}
      </div>
    </div>
  );
}

// ── Stat Card ────────────────────────────────────────────────────────────────

const STAT_BG: Record<string, string> = {
  amber: "bg-amber-50",  blue:  "bg-blue-50",
  green: "bg-green-50",  red:   "bg-red-50",
};
const STAT_ICON: Record<string, string> = {
  amber: "text-amber-500", blue:  "text-blue-500",
  green: "text-green-500", red:   "text-red-500",
};

function StatCard({
  label, value, color, Icon,
}: {
  label: string; value: number; color: string;
  Icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl px-4 py-3.5 flex items-center gap-3">
      <div className={`w-9 h-9 rounded-lg ${STAT_BG[color]} flex items-center justify-center shrink-0`}>
        <Icon className={`w-4.5 h-4.5 ${STAT_ICON[color]}`} />
      </div>
      <div>
        <p className="text-xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-400">{label}</p>
      </div>
    </div>
  );
}
