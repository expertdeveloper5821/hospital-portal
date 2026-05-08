"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { Loader2, BarChart2, ClipboardList, TrendingUp, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";

interface DispenseLog {
  prescriptionId: string; patientName: string;
  diagnosis: string; medicineCount: number;
  medicines: string[]; dispensedAt: string | null;
}

interface CategoryStock { category: string; stock: number; count: number; }
interface TopMed        { name: string; count: number; }

interface ReportData {
  dispensingLog:  DispenseLog[];
  stockByCategory: CategoryStock[];
  topMedicines:   TopMed[];
}

const CHART_COLORS = [
  "#3b82f6","#14b8a6","#8b5cf6","#f59e0b","#ef4444",
  "#10b981","#f97316","#6366f1","#ec4899","#06b6d4",
];

export default function PharmacyReports() {
  const [data, setData]     = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    fetch("/api/pharmacy/reports")
      .then((r) => r.ok ? r.json() : null)
      .then(setData)
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
      </div>
    );
  }

  if (!data) {
    return <p className="text-center text-sm text-gray-400 py-20">Failed to load reports</p>;
  }

  const today = new Date();

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <BarChart2 className="w-5 h-5 text-purple-600" />
        <h1 className="text-xl font-bold text-gray-900 flex-1">Pharmacy Reports</h1>
        <button
          onClick={load}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl px-3 py-2 hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />Refresh
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-gray-100 rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-gray-900">{data.dispensingLog.length}</p>
          <p className="text-xs text-gray-400 mt-1">Dispensed Today</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-gray-900">
            {data.dispensingLog.reduce((s, l) => s + l.medicineCount, 0)}
          </p>
          <p className="text-xs text-gray-400 mt-1">Medicines Dispensed Today</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-gray-900">
            {data.stockByCategory.reduce((s, c) => s + c.stock, 0).toLocaleString()}
          </p>
          <p className="text-xs text-gray-400 mt-1">Total Stock Units</p>
        </div>
      </div>

      {/* Daily dispensing log */}
      <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-blue-500" />
          <h2 className="text-sm font-semibold text-gray-700">
            Daily Dispensing Log — {format(today, "dd MMM yyyy")}
          </h2>
          <span className="ml-auto text-xs text-gray-400">{data.dispensingLog.length} record{data.dispensingLog.length !== 1 ? "s" : ""}</span>
        </div>

        {data.dispensingLog.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-10">No prescriptions dispensed today</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50 text-xs text-gray-400 uppercase tracking-wide">
                  <th className="text-left px-5 py-3 font-semibold">Patient</th>
                  <th className="text-left px-5 py-3 font-semibold">Diagnosis</th>
                  <th className="text-left px-5 py-3 font-semibold">Medicines</th>
                  <th className="text-left px-5 py-3 font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.dispensingLog.map((log) => (
                  <tr key={log.prescriptionId} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-medium text-gray-900">{log.patientName}</td>
                    <td className="px-5 py-3 text-gray-600 max-w-xs truncate">{log.diagnosis}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {log.medicines.slice(0, 3).map((m) => (
                          <span key={m} className="text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-full">{m}</span>
                        ))}
                        {log.medicines.length > 3 && (
                          <span className="text-xs text-gray-400">+{log.medicines.length - 3} more</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-400 text-xs whitespace-nowrap">
                      {log.dispensedAt ? format(parseISO(log.dispensedAt), "h:mm a") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Category-wise stock bar chart */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-5">
          <BarChart2 className="w-4 h-4 text-teal-500" />
          <h2 className="text-sm font-semibold text-gray-700">Stock by Category</h2>
        </div>
        {data.stockByCategory.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-8">No inventory data</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.stockByCategory} margin={{ top: 4, right: 16, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis
                dataKey="category"
                tick={{ fontSize: 11, fill: "#9ca3af" }}
                angle={-30}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} width={40} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
                formatter={(value) => [value, "Units in Stock"]}
              />
              <Bar dataKey="stock" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {data.stockByCategory.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </section>

      {/* Top 10 dispensed medicines */}
      <section className="bg-white border border-gray-100 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp className="w-4 h-4 text-purple-500" />
          <h2 className="text-sm font-semibold text-gray-700">Top 10 Dispensed — This Month</h2>
        </div>
        {data.topMedicines.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-8">No dispensing data this month</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bar chart */}
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={data.topMedicines}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#9ca3af" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}
                  formatter={(v) => [v, "Dispensed"]}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {data.topMedicines.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Ranked list */}
            <div className="space-y-2">
              {data.topMedicines.map((m, i) => {
                const max = data.topMedicines[0].count;
                const pct = Math.round((m.count / max) * 100);
                return (
                  <div key={m.name} className="flex items-center gap-3">
                    <span className="w-5 text-xs text-gray-400 font-medium text-right">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <p className="text-xs font-medium text-gray-800 truncate">{m.name}</p>
                        <span className="text-xs text-gray-500 ml-2 shrink-0">{m.count}×</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
