"use client";

import { useEffect, useState, useCallback } from "react";
import { format, parseISO } from "date-fns";
import { Loader2, ChevronLeft, ChevronRight, Search, Filter } from "lucide-react";
import StatusBadge from "@/components/shared/StatusBadge";

interface AuditEntry {
  _id: string;
  user: { name: string; email: string; role: string } | null;
  action: string; entity: string; entityId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null; createdAt: string;
}

const ACTION_COLORS: Record<string, string> = {
  USER_CREATED:          "bg-blue-100 text-blue-700",
  APPOINTMENT_BOOKED:    "bg-green-100 text-green-700",
  CONSULTATION_COMPLETED:"bg-purple-100 text-purple-700",
  BILL_PAID:             "bg-emerald-100 text-emerald-700",
  MEDICINE_DISPENSED:    "bg-orange-100 text-orange-700",
  VITALS_RECORDED:       "bg-cyan-100 text-cyan-700",
  LAB_RESULT_RECORDED:   "bg-indigo-100 text-indigo-700",
};

export default function AuditLogClient() {
  const [logs, setLogs]         = useState<AuditEntry[]>([]);
  const [loading, setLoading]   = useState(true);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actions, setActions]   = useState<string[]>([]);
  const [entities, setEntities] = useState<string[]>([]);

  const [userQ,   setUserQ]   = useState("");
  const [action,  setAction]  = useState("");
  const [entity,  setEntity]  = useState("");
  const [from,    setFrom]    = useState("");
  const [to,      setTo]      = useState("");

  const load = useCallback(async (p: number) => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(p) });
    if (userQ)  params.set("user",   userQ);
    if (action) params.set("action", action);
    if (entity) params.set("entity", entity);
    if (from)   params.set("from",   from);
    if (to)     params.set("to",     to);

    const res = await fetch(`/api/admin/audit-log?${params}`);
    if (res.ok) {
      const d = await res.json();
      setLogs(d.logs);
      setTotal(d.total);
      setTotalPages(d.totalPages);
      if (d.filters?.actions)  setActions(d.filters.actions);
      if (d.filters?.entities) setEntities(d.filters.entities);
    }
    setLoading(false);
  }, [userQ, action, entity, from, to]);

  useEffect(() => { setPage(1); }, [userQ, action, entity, from, to]);
  useEffect(() => { load(page); }, [load, page]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Audit Log</h1>
          <p className="text-sm text-gray-500">{total.toLocaleString()} total entries</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500 lg:col-span-1">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input value={userQ} onChange={(e) => setUserQ(e.target.value)} placeholder="User name…" className="flex-1 text-sm outline-none" />
        </div>
        <select value={action} onChange={(e) => setAction(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option value="">All actions</option>
          {actions.map((a) => <option key={a} value={a}>{a.replace(/_/g, " ")}</option>)}
        </select>
        <select value={entity} onChange={(e) => setEntity(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option value="">All entities</option>
          {entities.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="From" />
        <input type="date" value={to}   onChange={(e) => setTo(e.target.value)}   className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="To" />
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-sm text-gray-400">No audit entries found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">When</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">User</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Action</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Entity</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Details</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {format(parseISO(log.createdAt), "dd MMM HH:mm")}
                    </td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <div>
                          <p className="font-medium text-gray-900 text-xs">{log.user.name}</p>
                          <p className="text-xs text-gray-400">{log.user.role}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">System</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${ACTION_COLORS[log.action] ?? "bg-gray-100 text-gray-600"}`}>
                        {log.action.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-xs font-medium text-gray-700">{log.entity}</p>
                        {log.entityId && <p className="text-[10px] text-gray-400 font-mono">{log.entityId.slice(-8)}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      {log.details ? (
                        <p className="text-xs text-gray-500 truncate">
                          {Object.entries(log.details).map(([k, v]) => `${k}: ${String(v)}`).join(", ")}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 font-mono">{log.ip ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <p>Page {page} of {totalPages}</p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
