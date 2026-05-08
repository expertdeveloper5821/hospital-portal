"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Search, User, Loader2, AlertCircle, Plus, Trash2,
  IndianRupee, CreditCard, Smartphone, Banknote,
  CheckCircle, Printer, ArrowLeft, Receipt,
} from "lucide-react";

// ── Types ────────────────────────────────────────────────────────────────────

interface PatientResult {
  _id: string; name: string; email: string; phone: string | null;
  bloodGroup: string | null; dob: string | null;
}

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  category?: string;
}

interface BillSummary {
  appointmentId: string | null;
  appointmentDate: string | null;
  lineItems: (LineItem & { category: string })[];
}

type PaymentMode = "CASH" | "CARD" | "UPI";
type Phase = "search" | "build" | "paid";

const PAYMENT_MODES: { mode: PaymentMode; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { mode: "CASH", label: "Cash",   Icon: Banknote    },
  { mode: "CARD", label: "Card",   Icon: CreditCard  },
  { mode: "UPI",  label: "UPI",    Icon: Smartphone  },
];

let _uid = 0;
function uid() { return `item-${++_uid}`; }

// ── Print styles injected once ────────────────────────────────────────────────

const PRINT_STYLES = `
@media print {
  body > *:not(#print-invoice) { display: none !important; }
  #print-invoice { display: block !important; position: fixed; inset: 0; background: white; z-index: 9999; padding: 32px; }
}
`;

export default function BillingClient() {
  const [phase, setPhase] = useState<Phase>("search");

  // Patient search
  const [query, setQuery]             = useState("");
  const [results, setResults]         = useState<PatientResult[]>([]);
  const [searching, setSearching]     = useState(false);
  const [patient, setPatient]         = useState<PatientResult | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bill state
  const [billId, setBillId]           = useState<string | null>(null);
  const [apptId, setApptId]           = useState<string | null>(null);
  const [apptDate, setApptDate]       = useState<string | null>(null);
  const [items, setItems]             = useState<LineItem[]>([]);
  const [discountMode, setDiscountMode] = useState<"amount" | "percent">("amount");
  const [discountVal, setDiscountVal] = useState("");
  const [taxPct, setTaxPct]           = useState("0");
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  // Payment
  const [payMode, setPayMode]         = useState<PaymentMode>("CASH");
  const [payRef, setPayRef]           = useState("");
  const [paying, setPaying]           = useState(false);
  const [paidAt, setPaidAt]           = useState<string | null>(null);

  // Print
  const [printData, setPrintData]     = useState<any>(null);

  // Inject print styles once
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = PRINT_STYLES;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  // ── Patient search debounce ─────────────────────────────────────────────

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/reception/patients/search?q=${encodeURIComponent(query)}`);
        setResults(res.ok ? await res.json() : []);
      } finally { setSearching(false); }
    }, 300);
  }, [query]);

  // ── Derived totals ──────────────────────────────────────────────────────

  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const discountAmt = discountMode === "percent"
    ? Math.round(subtotal * (parseFloat(discountVal || "0") / 100) * 100) / 100
    : parseFloat(discountVal || "0");
  const taxableAmt = Math.max(0, subtotal - discountAmt);
  const taxAmt     = Math.round(taxableAmt * (parseFloat(taxPct || "0") / 100) * 100) / 100;
  const totalAmt   = Math.max(0, taxableAmt + taxAmt);

  // ── Select patient + auto-load summary ─────────────────────────────────

  async function selectPatient(p: PatientResult) {
    setPatient(p);
    setQuery("");
    setResults([]);
    setLoadingSummary(true);
    setError("");
    try {
      const res = await fetch(`/api/reception/billing/summary/${p._id}`);
      if (!res.ok) throw new Error("Failed to load bill summary");
      const data: BillSummary = await res.json();
      setApptId(data.appointmentId);
      setApptDate(data.appointmentDate);
      setItems(data.lineItems.map((li) => ({ ...li, id: uid() })));
    } catch {
      setItems([]);
    } finally {
      setLoadingSummary(false);
      setPhase("build");
    }
  }

  // ── Line item CRUD ──────────────────────────────────────────────────────

  function addItem() {
    setItems((prev) => [...prev, { id: uid(), description: "", quantity: 1, unitPrice: 0, total: 0 }]);
  }

  function updateItem(id: string, field: keyof LineItem, raw: string) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: field === "description" ? raw : parseFloat(raw) || 0 };
        updated.total = Math.round(updated.quantity * updated.unitPrice * 100) / 100;
        return updated;
      })
    );
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  // ── Save bill ───────────────────────────────────────────────────────────

  async function saveBill(): Promise<string | null> {
    if (!patient || items.length === 0) return null;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/reception/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId:    patient._id,
          appointmentId: apptId,
          lineItems:    items.map(({ id: _, category: __, ...rest }) => rest),
          subtotal:     Math.round(subtotal * 100) / 100,
          discount:     Math.round(discountAmt * 100) / 100,
          tax:          Math.round(taxAmt * 100) / 100,
          totalAmount:  Math.round(totalAmt * 100) / 100,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save bill");
      setBillId(data._id);
      return data._id;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  // ── Pay bill ────────────────────────────────────────────────────────────

  async function pay() {
    setPaying(true);
    setError("");
    try {
      let id = billId;
      if (!id) { id = await saveBill(); }
      if (!id) return;
      const res = await fetch(`/api/reception/billing/${id}/pay`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMode: payMode, paymentRef: payRef.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Payment failed");
      setPaidAt(data.paidAt);
      setPhase("paid");
      await loadPrintData(id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setPaying(false);
    }
  }

  async function loadPrintData(id: string) {
    try {
      const res = await fetch(`/api/reception/billing/${id}`);
      if (res.ok) setPrintData(await res.json());
    } catch { /* best effort */ }
  }

  function reset() {
    setPhase("search"); setPatient(null); setItems([]);
    setDiscountVal(""); setTaxPct("0"); setBillId(null);
    setApptId(null); setApptDate(null);
    setPayRef(""); setPaidAt(null); setPrintData(null); setError("");
  }

  function printInvoice() {
    window.print();
  }

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        {phase !== "search" && (
          <button onClick={reset} className="text-gray-400 hover:text-gray-700 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
          {patient && <p className="text-sm text-gray-500 mt-0.5">{patient.name}</p>}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl px-4 py-3 mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* ── Phase: Search ── */}
      {phase === "search" && (
        <div className="bg-white border border-gray-100 rounded-2xl p-6">
          <p className="text-sm text-gray-600 mb-4">Search for a patient to begin billing.</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email or phone…"
              className="w-full pl-10 pr-10 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />}
          </div>

          {results.length > 0 && (
            <div className="mt-2 border border-gray-100 rounded-xl overflow-hidden">
              {results.map((p) => (
                <button key={p._id} onClick={() => selectPatient(p)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0 text-left">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm shrink-0">
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.phone ?? p.email}{p.bloodGroup ? ` · ${p.bloodGroup}` : ""}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {loadingSummary && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          )}
        </div>
      )}

      {/* ── Phase: Build ── */}
      {phase === "build" && patient && (
        <div className="space-y-5">
          {/* Patient card */}
          <div className="bg-white border border-gray-100 rounded-xl px-5 py-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold">
              {patient.name.charAt(0)}
            </div>
            <div>
              <p className="font-medium text-gray-900">{patient.name}</p>
              <p className="text-xs text-gray-500">{patient.phone ?? patient.email}{patient.bloodGroup ? ` · ${patient.bloodGroup}` : ""}</p>
            </div>
            {apptDate && (
              <div className="ml-auto text-xs text-gray-400">
                Appointment: {format(parseISO(apptDate), "dd MMM yyyy")}
              </div>
            )}
          </div>

          {/* Line items */}
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Line Items</h2>
              <button onClick={addItem}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700">
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            <div className="divide-y divide-gray-50">
              {/* Header */}
              <div className="grid grid-cols-12 gap-2 px-5 py-2 text-xs text-gray-400 font-medium">
                <span className="col-span-5">Description</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-2 text-right">Unit Price (₹)</span>
                <span className="col-span-2 text-right">Total (₹)</span>
                <span className="col-span-1" />
              </div>

              {items.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-8">No items yet. Click "Add Item" to start.</p>
              )}

              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 px-5 py-2.5 items-center">
                  <div className="col-span-5">
                    <input
                      value={item.description}
                      onChange={(e) => updateItem(item.id, "description", e.target.value)}
                      placeholder="Description…"
                      className={`${INPUT} w-full`}
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number" min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, "quantity", e.target.value)}
                      className={`${INPUT} w-full text-right`}
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number" min="0" step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, "unitPrice", e.target.value)}
                      className={`${INPUT} w-full text-right`}
                    />
                  </div>
                  <div className="col-span-2 text-right text-sm font-medium text-gray-800 pr-1">
                    {fmt(item.total)}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button onClick={() => removeItem(item.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals block */}
            <div className="border-t border-gray-100 px-5 py-4 space-y-2">
              <TotalRow label="Subtotal" value={subtotal} />

              {/* Discount */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Discount</span>
                  <div className="flex rounded-lg overflow-hidden border border-gray-200 text-xs">
                    {(["amount","percent"] as const).map((m) => (
                      <button key={m} onClick={() => setDiscountMode(m)}
                        className={`px-2 py-1 ${discountMode === m ? "bg-blue-600 text-white" : "bg-white text-gray-500"}`}>
                        {m === "amount" ? "₹" : "%"}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number" min="0" step="0.01"
                    value={discountVal}
                    onChange={(e) => setDiscountVal(e.target.value)}
                    placeholder="0"
                    className="w-20 text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400 text-right"
                  />
                </div>
                <span className="text-sm text-red-600">−{fmt(discountAmt)}</span>
              </div>

              {/* Tax */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">GST</span>
                  <input
                    type="number" min="0" max="100" step="0.1"
                    value={taxPct}
                    onChange={(e) => setTaxPct(e.target.value)}
                    placeholder="0"
                    className="w-16 text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400 text-right"
                  />
                  <span className="text-xs text-gray-400">%</span>
                </div>
                <span className="text-sm text-gray-600">+{fmt(taxAmt)}</span>
              </div>

              <div className="border-t border-gray-200 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900">Total Amount</span>
                  <span className="text-2xl font-bold text-gray-900 flex items-center">
                    <IndianRupee className="w-5 h-5" />{fmt(totalAmt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment section */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Payment</h2>

            <div className="flex gap-3 mb-4">
              {PAYMENT_MODES.map(({ mode, label, Icon }) => (
                <button key={mode} onClick={() => setPayMode(mode)}
                  className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl border-2 transition-colors ${payMode === mode ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-gray-200"}`}>
                  <Icon className={`w-5 h-5 ${payMode === mode ? "text-blue-600" : "text-gray-400"}`} />
                  <span className={`text-xs font-medium ${payMode === mode ? "text-blue-700" : "text-gray-500"}`}>{label}</span>
                </button>
              ))}
            </div>

            {payMode !== "CASH" && (
              <div className="mb-4">
                <label className="block text-xs font-medium text-gray-600 mb-1">Reference / Transaction ID</label>
                <input
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder={payMode === "UPI" ? "UPI transaction ID…" : "Card last 4 digits or ref…"}
                  className={`${INPUT} w-full`}
                />
              </div>
            )}

            <button
              onClick={pay}
              disabled={paying || items.length === 0}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {paying ? <Loader2 className="w-5 h-5 animate-spin" /> : <IndianRupee className="w-5 h-5" />}
              {paying ? "Processing…" : `Mark as Paid · ₹${fmt(totalAmt)}`}
            </button>
          </div>
        </div>
      )}

      {/* ── Phase: Paid ── */}
      {phase === "paid" && patient && (
        <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Payment Successful</h2>
          <p className="text-gray-500 text-sm mb-1">{patient.name}</p>
          <p className="text-3xl font-bold text-gray-900 mt-3 mb-1 flex items-center justify-center">
            <IndianRupee className="w-6 h-6" />{fmt(totalAmt)}
          </p>
          <p className="text-xs text-gray-400 mb-6">
            {payMode} {payRef ? `· ${payRef}` : ""} · {paidAt ? format(new Date(paidAt), "dd MMM yyyy, HH:mm") : ""}
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={printInvoice}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-medium">
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
            <button onClick={reset}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-sm font-medium">
              <Receipt className="w-4 h-4" /> New Bill
            </button>
          </div>
        </div>
      )}

      {/* ── Print invoice (hidden until print) ── */}
      {printData && (
        <div id="print-invoice" style={{ display: "none" }}>
          <PrintInvoice data={printData} />
        </div>
      )}
    </div>
  );
}

// ── Print Invoice component ───────────────────────────────────────────────────

function PrintInvoice({ data }: { data: any }) {
  const subtotal = data.lineItems.reduce((s: number, i: any) => s + i.total, 0);
  return (
    <div style={{ fontFamily: "sans-serif", color: "#111", maxWidth: 680, margin: "0 auto" }}>
      {/* Letterhead */}
      <div style={{ borderBottom: "2px solid #2563eb", paddingBottom: 16, marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: 22, color: "#1e40af" }}>City Hospital</h1>
        <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b7280" }}>123 Medical Lane, Healthcare City · Tel: +91 98765 43210</p>
        <h2 style={{ margin: "16px 0 0", fontSize: 16, color: "#374151" }}>Tax Invoice</h2>
      </div>

      {/* Bill meta */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ fontSize: 13 }}>
          <p style={{ margin: "2px 0", fontWeight: 600 }}>{data.patient?.name}</p>
          <p style={{ margin: "2px 0", color: "#6b7280" }}>{data.patient?.phone ?? data.patient?.email}</p>
          {data.patient?.bloodGroup && <p style={{ margin: "2px 0", color: "#6b7280" }}>Blood Group: {data.patient.bloodGroup}</p>}
        </div>
        <div style={{ fontSize: 13, textAlign: "right" }}>
          <p style={{ margin: "2px 0", color: "#6b7280" }}>Bill No: {data._id?.slice(-8).toUpperCase()}</p>
          <p style={{ margin: "2px 0", color: "#6b7280" }}>Date: {data.paidAt ? format(new Date(data.paidAt), "dd MMM yyyy") : format(new Date(data.createdAt), "dd MMM yyyy")}</p>
          {data.appointment?.doctorName && <p style={{ margin: "2px 0", color: "#6b7280" }}>Dr. {data.appointment.doctorName}</p>}
        </div>
      </div>

      {/* Items table */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 16 }}>
        <thead>
          <tr style={{ background: "#f3f4f6" }}>
            <th style={{ padding: "8px 10px", textAlign: "left", fontWeight: 600 }}>#</th>
            <th style={{ padding: "8px 10px", textAlign: "left", fontWeight: 600 }}>Description</th>
            <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 600 }}>Qty</th>
            <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 600 }}>Unit Price</th>
            <th style={{ padding: "8px 10px", textAlign: "right", fontWeight: 600 }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {data.lineItems.map((item: any, i: number) => (
            <tr key={i} style={{ borderBottom: "1px solid #e5e7eb" }}>
              <td style={{ padding: "7px 10px" }}>{i + 1}</td>
              <td style={{ padding: "7px 10px" }}>{item.description}</td>
              <td style={{ padding: "7px 10px", textAlign: "right" }}>{item.quantity}</td>
              <td style={{ padding: "7px 10px", textAlign: "right" }}>₹{fmt(item.unitPrice)}</td>
              <td style={{ padding: "7px 10px", textAlign: "right" }}>₹{fmt(item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <table style={{ fontSize: 13, minWidth: 260 }}>
          <tbody>
            <tr><td style={{ padding: "3px 10px", color: "#6b7280" }}>Subtotal</td><td style={{ padding: "3px 10px", textAlign: "right" }}>₹{fmt(subtotal)}</td></tr>
            {data.discount > 0 && <tr><td style={{ padding: "3px 10px", color: "#dc2626" }}>Discount</td><td style={{ padding: "3px 10px", textAlign: "right", color: "#dc2626" }}>−₹{fmt(data.discount)}</td></tr>}
            {data.tax > 0 && <tr><td style={{ padding: "3px 10px", color: "#6b7280" }}>GST</td><td style={{ padding: "3px 10px", textAlign: "right" }}>+₹{fmt(data.tax)}</td></tr>}
            <tr style={{ borderTop: "2px solid #111", fontWeight: 700 }}>
              <td style={{ padding: "6px 10px" }}>Total</td>
              <td style={{ padding: "6px 10px", textAlign: "right", fontSize: 16 }}>₹{fmt(data.totalAmount)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Payment info */}
      {data.status === "PAID" && (
        <div style={{ marginTop: 24, padding: "12px 16px", background: "#f0fdf4", borderRadius: 8, fontSize: 13 }}>
          <p style={{ margin: 0, fontWeight: 600, color: "#166534" }}>✓ Paid via {data.paymentMode}{data.paymentRef ? ` (${data.paymentRef})` : ""}</p>
          {data.paidAt && <p style={{ margin: "2px 0 0", color: "#6b7280" }}>on {format(new Date(data.paidAt), "dd MMM yyyy, HH:mm")}</p>}
        </div>
      )}

      <p style={{ marginTop: 32, fontSize: 11, color: "#9ca3af", textAlign: "center" }}>Thank you for choosing City Hospital. Get well soon!</p>
    </div>
  );
}

const INPUT = "text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400";

function fmt(n: number) {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-600">{label}</span>
      <span className="text-gray-800">₹{fmt(value)}</span>
    </div>
  );
}
