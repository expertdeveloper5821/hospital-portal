"use client";

import { useCallback, useEffect, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import {
  Filter, Search, Eye, Printer, Loader2, AlertCircle,
  IndianRupee, CheckCircle, Clock, XCircle,
} from "lucide-react";

interface BillRow {
  _id: string;
  patientName: string;
  patientPhone: string | null;
  totalAmount: number;
  status: string;
  paymentMode: string | null;
  paidAt: string | null;
  createdAt: string;
}

const STATUS_OPTS = ["", "PENDING", "PAID", "PARTIALLY_PAID"];
const STATUS_COLORS: Record<string, string> = {
  PAID:           "bg-green-100 text-green-700",
  PENDING:        "bg-yellow-100 text-yellow-700",
  PARTIALLY_PAID: "bg-orange-100 text-orange-700",
};
const STATUS_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  PAID:           CheckCircle,
  PENDING:        Clock,
  PARTIALLY_PAID: XCircle,
};

export default function BillHistory() {
  const [bills, setBills]       = useState<BillRow[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [search, setSearch]     = useState("");
  const [status, setStatus]     = useState("");
  const [from, setFrom]         = useState(() => format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [to, setTo]             = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [printLoading, setPrintLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (from)   params.set("from",   from);
      if (to)     params.set("to",     to);
      const res = await fetch(`/api/reception/billing?${params}`);
      if (!res.ok) throw new Error();
      setBills(await res.json());
    } catch {
      setError("Could not load billing history.");
    } finally {
      setLoading(false);
    }
  }, [status, from, to]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? bills.filter(
        (b) =>
          b.patientName.toLowerCase().includes(search.toLowerCase()) ||
          (b.patientPhone ?? "").includes(search)
      )
    : bills;

  async function printBill(id: string) {
    setPrintLoading(id);
    try {
      const res = await fetch(`/api/reception/billing/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      const html = buildPrintHtml(data);
      const w = window.open("", "_blank");
      if (!w) return;
      w.document.write(html);
      w.document.close();
      w.print();
    } finally {
      setPrintLoading(null);
    }
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Billing History</h1>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 mb-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-gray-500 mb-1">Search patient</label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or phone…"
              className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {STATUS_OPTS.map((s) => (
              <option key={s} value={s}>{s || "All Statuses"}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm mb-4">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">
          <span className="col-span-3">Patient</span>
          <span className="col-span-2">Date</span>
          <span className="col-span-2 text-right">Amount</span>
          <span className="col-span-2">Status</span>
          <span className="col-span-2">Payment</span>
          <span className="col-span-1 text-right">Actions</span>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-12">No bills found.</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {filtered.map((b) => {
              const StatusIcon = STATUS_ICONS[b.status] ?? Clock;
              return (
                <li key={b._id} className="grid grid-cols-12 gap-2 px-5 py-3.5 items-center hover:bg-gray-50/50 transition-colors">
                  <div className="col-span-3">
                    <p className="text-sm font-medium text-gray-900">{b.patientName}</p>
                    {b.patientPhone && <p className="text-xs text-gray-400">{b.patientPhone}</p>}
                  </div>
                  <div className="col-span-2 text-sm text-gray-600">
                    {format(parseISO(b.createdAt), "dd MMM yyyy")}
                  </div>
                  <div className="col-span-2 text-right text-sm font-semibold text-gray-900 flex items-center justify-end gap-0.5">
                    <IndianRupee className="w-3 h-3" />{b.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </div>
                  <div className="col-span-2">
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[b.status] ?? "bg-gray-100 text-gray-600"}`}>
                      <StatusIcon className="w-3 h-3" />
                      {b.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="col-span-2 text-xs text-gray-500">
                    {b.paymentMode ?? "—"}
                    {b.paidAt && <span className="block text-gray-400">{format(parseISO(b.paidAt), "dd MMM, HH:mm")}</span>}
                  </div>
                  <div className="col-span-1 flex items-center justify-end gap-1">
                    <button
                      onClick={() => printBill(b._id)}
                      disabled={printLoading === b._id}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
                      title="Print"
                    >
                      {printLoading === b._id
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Printer className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="text-xs text-gray-400 mt-3 text-right">{filtered.length} record{filtered.length !== 1 ? "s" : ""}</p>
    </div>
  );
}

function buildPrintHtml(data: any): string {
  const rows = data.lineItems
    .map(
      (item: any, i: number) =>
        `<tr style="border-bottom:1px solid #e5e7eb">
          <td style="padding:7px 10px">${i + 1}</td>
          <td style="padding:7px 10px">${item.description}</td>
          <td style="padding:7px 10px;text-align:right">${item.quantity}</td>
          <td style="padding:7px 10px;text-align:right">₹${item.unitPrice.toFixed(2)}</td>
          <td style="padding:7px 10px;text-align:right">₹${item.total.toFixed(2)}</td>
        </tr>`
    )
    .join("");

  return `<!DOCTYPE html><html><head><title>Invoice</title>
    <style>body{font-family:sans-serif;padding:32px;color:#111}table{width:100%;border-collapse:collapse}th{background:#f3f4f6;text-align:left;padding:8px 10px;font-size:12px;font-weight:600}</style>
    </head><body>
    <div style="border-bottom:2px solid #2563eb;padding-bottom:16px;margin-bottom:20px">
      <h1 style="margin:0;font-size:22px;color:#1e40af">City Hospital</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#6b7280">123 Medical Lane · Tel: +91 98765 43210</p>
      <h2 style="margin:16px 0 0;font-size:16px">Tax Invoice</h2>
    </div>
    <div style="display:flex;justify-content:space-between;margin-bottom:20px;font-size:13px">
      <div>
        <p style="margin:2px 0;font-weight:600">${data.patient?.name ?? ""}</p>
        <p style="margin:2px 0;color:#6b7280">${data.patient?.phone ?? data.patient?.email ?? ""}</p>
      </div>
      <div style="text-align:right">
        <p style="margin:2px 0;color:#6b7280">Bill No: ${data._id?.slice(-8).toUpperCase()}</p>
        <p style="margin:2px 0;color:#6b7280">Date: ${format(new Date(data.paidAt ?? data.createdAt), "dd MMM yyyy")}</p>
        ${data.appointment?.doctorName ? `<p style="margin:2px 0;color:#6b7280">Dr. ${data.appointment.doctorName}</p>` : ""}
      </div>
    </div>
    <table>
      <thead><tr><th>#</th><th>Description</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="display:flex;justify-content:flex-end;margin-top:16px">
      <table style="font-size:13px;min-width:240px">
        <tr><td style="padding:3px 10px;color:#6b7280">Subtotal</td><td style="text-align:right">₹${data.subtotal?.toFixed(2)}</td></tr>
        ${data.discount > 0 ? `<tr><td style="padding:3px 10px;color:#dc2626">Discount</td><td style="text-align:right;color:#dc2626">−₹${data.discount?.toFixed(2)}</td></tr>` : ""}
        ${data.tax > 0 ? `<tr><td style="padding:3px 10px;color:#6b7280">GST</td><td style="text-align:right">+₹${data.tax?.toFixed(2)}</td></tr>` : ""}
        <tr style="border-top:2px solid #111;font-weight:700"><td style="padding:6px 10px">Total</td><td style="padding:6px 10px;text-align:right;font-size:16px">₹${data.totalAmount?.toFixed(2)}</td></tr>
      </table>
    </div>
    ${data.status === "PAID" ? `<div style="margin-top:24px;padding:12px 16px;background:#f0fdf4;border-radius:8px;font-size:13px"><p style="margin:0;font-weight:600;color:#166534">✓ Paid via ${data.paymentMode}${data.paymentRef ? ` (${data.paymentRef})` : ""}</p></div>` : ""}
    <p style="margin-top:32px;font-size:11px;color:#9ca3af;text-align:center">Thank you for choosing City Hospital.</p>
    </body></html>`;
}
