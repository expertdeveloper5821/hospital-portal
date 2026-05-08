"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { format } from "date-fns";
import {
  Package, Plus, Search, Loader2, X, ChevronDown,
  AlertCircle, AlertOctagon, Edit2, ArrowUpDown,
} from "lucide-react";

interface Med {
  _id: string; name: string; genericName: string | null;
  category: string; manufacturer: string | null;
  stock: number; unit: string; pricePerUnit: number;
  expiryDate: string; lowStockThreshold: number;
}

type AdjustReason = "RESTOCK" | "RETURN" | "WRITEOFF" | "DISPENSED";
const REASON_LABELS: Record<AdjustReason, string> = {
  RESTOCK:  "Restock",
  RETURN:   "Return from patient",
  WRITEOFF: "Write-off / Damaged",
  DISPENSED:"Manual Dispensed",
};
const ADD_REASONS: AdjustReason[]    = ["RESTOCK", "RETURN"];
const REMOVE_REASONS: AdjustReason[] = ["WRITEOFF", "DISPENSED"];

const BLANK_FORM = {
  name: "", genericName: "", category: "", manufacturer: "",
  stock: "", unit: "", pricePerUnit: "", expiryDate: "", lowStockThreshold: "10",
};

export default function InventoryClient() {
  const [meds, setMeds]           = useState<Med[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [lowOnly, setLowOnly]     = useState(false);
  const [expiringOnly, setExpiringOnly] = useState(false);

  const [addOpen, setAddOpen]     = useState(false);
  const [addForm, setAddForm]     = useState({ ...BLANK_FORM });
  const [addSaving, setAddSaving] = useState(false);
  const [addErr, setAddErr]       = useState("");

  const [editTarget, setEditTarget] = useState<Med | null>(null);
  const [editForm, setEditForm]     = useState({ ...BLANK_FORM });
  const [editSaving, setEditSaving] = useState(false);
  const [editErr, setEditErr]       = useState("");

  const [adjTarget, setAdjTarget] = useState<Med | null>(null);
  const [adjReason, setAdjReason] = useState<AdjustReason>("RESTOCK");
  const [adjQty, setAdjQty]       = useState("");
  const [adjSaving, setAdjSaving] = useState(false);
  const [adjErr, setAdjErr]       = useState("");

  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchMeds = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search)       params.set("search", search);
    if (catFilter)    params.set("category", catFilter);
    if (lowOnly)      params.set("lowStock", "true");
    if (expiringOnly) params.set("expiring", "true");
    fetch(`/api/pharmacy/medicines?${params}`)
      .then((r) => r.ok ? r.json() : [])
      .then(setMeds)
      .finally(() => setLoading(false));
  }, [search, catFilter, lowOnly, expiringOnly]);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(fetchMeds, 300);
    return () => { if (debounce.current) clearTimeout(debounce.current); };
  }, [fetchMeds]);

  const categories = [...new Set(meds.map((m) => m.category))].sort();

  function stockBar(med: Med) {
    if (med.stock === 0) return { pct: 0, color: "bg-red-500" };
    const pct = Math.min((med.stock / (med.lowStockThreshold || 1)) * 100, 100);
    const color = med.stock <= med.lowStockThreshold ? "bg-amber-400" : "bg-green-500";
    return { pct, color };
  }

  function isExpiringSoon(dateStr: string) {
    const d = new Date(dateStr);
    const soon = new Date(); soon.setDate(soon.getDate() + 30);
    return d <= soon && d > new Date();
  }

  /* ---- Add medicine ---- */
  async function handleAdd() {
    setAddErr("");
    if (!addForm.name.trim() || !addForm.category.trim() || !addForm.unit.trim() || !addForm.expiryDate) {
      setAddErr("Name, category, unit and expiry date are required.");
      return;
    }
    setAddSaving(true);
    const res = await fetch("/api/pharmacy/medicines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: addForm.name.trim(),
        genericName: addForm.genericName.trim() || undefined,
        category: addForm.category.trim(),
        manufacturer: addForm.manufacturer.trim() || undefined,
        stock: Number(addForm.stock) || 0,
        unit: addForm.unit.trim(),
        pricePerUnit: Number(addForm.pricePerUnit) || 0,
        expiryDate: addForm.expiryDate,
        lowStockThreshold: Number(addForm.lowStockThreshold) || 10,
      }),
    });
    setAddSaving(false);
    if (res.ok) { setAddOpen(false); setAddForm({ ...BLANK_FORM }); fetchMeds(); }
    else { const d = await res.json(); setAddErr(d.error ?? "Failed to add medicine"); }
  }

  /* ---- Edit medicine ---- */
  function openEdit(med: Med) {
    setEditTarget(med);
    setEditForm({
      name: med.name, genericName: med.genericName ?? "",
      category: med.category, manufacturer: med.manufacturer ?? "",
      stock: String(med.stock), unit: med.unit,
      pricePerUnit: String(med.pricePerUnit),
      expiryDate: med.expiryDate ? med.expiryDate.split("T")[0] : "",
      lowStockThreshold: String(med.lowStockThreshold),
    });
    setEditErr("");
  }

  async function handleEdit() {
    if (!editTarget) return;
    setEditErr("");
    setEditSaving(true);
    const res = await fetch(`/api/pharmacy/medicines/${editTarget._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editForm.name.trim() || undefined,
        genericName: editForm.genericName.trim() || undefined,
        category: editForm.category.trim() || undefined,
        manufacturer: editForm.manufacturer.trim() || undefined,
        pricePerUnit: editForm.pricePerUnit !== "" ? Number(editForm.pricePerUnit) : undefined,
        expiryDate: editForm.expiryDate || undefined,
        lowStockThreshold: editForm.lowStockThreshold !== "" ? Number(editForm.lowStockThreshold) : undefined,
        unit: editForm.unit.trim() || undefined,
      }),
    });
    setEditSaving(false);
    if (res.ok) { setEditTarget(null); fetchMeds(); }
    else { const d = await res.json(); setEditErr(d.error ?? "Failed to update"); }
  }

  /* ---- Stock adjust ---- */
  function openAdjust(med: Med) {
    setAdjTarget(med);
    setAdjReason("RESTOCK");
    setAdjQty("");
    setAdjErr("");
  }

  async function handleAdjust() {
    if (!adjTarget) return;
    setAdjErr("");
    const qty = Number(adjQty);
    if (!Number.isFinite(qty) || qty <= 0) { setAdjErr("Enter a positive quantity."); return; }
    setAdjSaving(true);
    const res = await fetch(`/api/pharmacy/medicines/${adjTarget._id}/adjust`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: adjReason, quantity: qty }),
    });
    setAdjSaving(false);
    if (res.ok) { setAdjTarget(null); fetchMeds(); }
    else { const d = await res.json(); setAdjErr(d.error ?? "Adjustment failed"); }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Package className="w-5 h-5 text-teal-600" />
        <h1 className="text-xl font-bold text-gray-900 flex-1">Inventory</h1>
        <button
          onClick={() => { setAddOpen(true); setAddErr(""); setAddForm({ ...BLANK_FORM }); }}
          className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-teal-700"
        >
          <Plus className="w-4 h-4" />Add Medicine
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-44">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicines..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="relative">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
        <button
          onClick={() => setLowOnly((p) => !p)}
          className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
            lowOnly ? "bg-amber-100 text-amber-800 border-amber-200" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
          }`}
        >
          Low Stock
        </button>
        <button
          onClick={() => setExpiringOnly((p) => !p)}
          className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
            expiringOnly ? "bg-orange-100 text-orange-800 border-orange-200" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
          }`}
        >
          Expiring Soon
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
      ) : meds.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-12">No medicines found</p>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50 text-xs text-gray-400 uppercase tracking-wide">
                  <th className="text-left px-5 py-3 font-semibold">Medicine</th>
                  <th className="text-left px-5 py-3 font-semibold">Category</th>
                  <th className="text-left px-5 py-3 font-semibold">Stock</th>
                  <th className="text-left px-5 py-3 font-semibold">Price</th>
                  <th className="text-left px-5 py-3 font-semibold">Expiry</th>
                  <th className="text-left px-5 py-3 font-semibold">Threshold</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {meds.map((med) => {
                  const bar  = stockBar(med);
                  const oos  = med.stock === 0;
                  const low  = !oos && med.stock <= med.lowStockThreshold;
                  const exp  = isExpiringSoon(med.expiryDate);
                  return (
                    <tr key={med._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          {oos && <AlertOctagon className="w-3.5 h-3.5 text-red-500 shrink-0" />}
                          {!oos && low && <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          <div>
                            <p className="font-semibold text-gray-900">{med.name}</p>
                            {med.genericName && <p className="text-xs text-gray-400">{med.genericName}</p>}
                            {med.manufacturer && <p className="text-xs text-gray-300">{med.manufacturer}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-600">{med.category}</td>
                      <td className="px-5 py-3">
                        <div className="space-y-1 min-w-28">
                          <div className="flex items-center justify-between text-xs">
                            <span className={`font-semibold ${oos ? "text-red-600" : low ? "text-amber-600" : "text-gray-900"}`}>
                              {med.stock} {med.unit}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${bar.color}`}
                              style={{ width: `${bar.pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-700">₹{med.pricePerUnit}/{med.unit}</td>
                      <td className="px-5 py-3">
                        <span className={`text-xs ${exp ? "text-orange-600 font-semibold" : "text-gray-500"}`}>
                          {format(new Date(med.expiryDate), "dd MMM yyyy")}
                          {exp && " ⚠"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-500 text-xs">{med.lowStockThreshold} {med.unit}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => openAdjust(med)}
                            className="flex items-center gap-1 text-xs text-teal-600 hover:text-teal-800 font-medium"
                          >
                            <ArrowUpDown className="w-3.5 h-3.5" />Adjust
                          </button>
                          <button
                            onClick={() => openEdit(med)}
                            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 font-medium"
                          >
                            <Edit2 className="w-3.5 h-3.5" />Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-gray-50 text-xs text-gray-400">
            {meds.length} medicine{meds.length !== 1 ? "s" : ""}
          </div>
        </div>
      )}

      {/* Add modal */}
      {addOpen && (
        <Modal title="Add Medicine" onClose={() => setAddOpen(false)}>
          <MedForm form={addForm} onChange={(k, v) => setAddForm((p) => ({ ...p, [k]: v }))} error={addErr} />
          <div className="flex gap-3 mt-5">
            <button onClick={() => setAddOpen(false)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleAdd}
              disabled={addSaving}
              className="flex-1 bg-teal-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {addSaving && <Loader2 className="w-4 h-4 animate-spin" />}Add Medicine
            </button>
          </div>
        </Modal>
      )}

      {/* Edit modal */}
      {editTarget && (
        <Modal title={`Edit — ${editTarget.name}`} onClose={() => setEditTarget(null)}>
          <MedForm form={editForm} onChange={(k, v) => setEditForm((p) => ({ ...p, [k]: v }))} error={editErr} hideStock />
          <div className="flex gap-3 mt-5">
            <button onClick={() => setEditTarget(null)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleEdit}
              disabled={editSaving}
              className="flex-1 bg-blue-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {editSaving && <Loader2 className="w-4 h-4 animate-spin" />}Save Changes
            </button>
          </div>
        </Modal>
      )}

      {/* Adjust modal */}
      {adjTarget && (
        <Modal title={`Adjust Stock — ${adjTarget.name}`} onClose={() => setAdjTarget(null)}>
          <p className="text-sm text-gray-500 mb-4">Current stock: <strong className="text-gray-900">{adjTarget.stock} {adjTarget.unit}</strong></p>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Reason</label>
              <div className="grid grid-cols-2 gap-2">
                {([...ADD_REASONS, ...REMOVE_REASONS] as AdjustReason[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setAdjReason(r)}
                    className={`py-2 px-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                      adjReason === r
                        ? ADD_REASONS.includes(r)
                          ? "bg-green-50 border-green-300 text-green-800"
                          : "bg-red-50 border-red-300 text-red-800"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <span className="block text-xs mb-0.5">{ADD_REASONS.includes(r) ? "+ Add" : "− Remove"}</span>
                    {REASON_LABELS[r]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Quantity ({adjTarget.unit})</label>
              <input
                type="number"
                min={1}
                value={adjQty}
                onChange={(e) => setAdjQty(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                placeholder="Enter quantity"
              />
            </div>
            {adjErr && <p className="text-xs text-red-600">{adjErr}</p>}
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={() => setAdjTarget(null)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleAdjust}
              disabled={adjSaving}
              className={`flex-1 text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 ${
                ADD_REASONS.includes(adjReason) ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {adjSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {ADD_REASONS.includes(adjReason) ? "Add Stock" : "Remove Stock"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ---- Shared sub-components ---- */

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
          <p className="font-semibold text-gray-900 flex-1 text-sm">{title}</p>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

type FormState = typeof BLANK_FORM;

function MedForm({
  form, onChange, error, hideStock,
}: {
  form: FormState;
  onChange: (key: keyof FormState, value: string) => void;
  error: string;
  hideStock?: boolean;
}) {
  const field = (label: string, key: keyof FormState, opts?: { type?: string; placeholder?: string }) => (
    <div>
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">{label}</label>
      <input
        type={opts?.type ?? "text"}
        value={form[key]}
        onChange={(e) => onChange(key, e.target.value)}
        placeholder={opts?.placeholder}
        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="col-span-2">{field("Medicine Name *", "name", { placeholder: "e.g. Paracetamol 500mg" })}</div>
      <div className="col-span-2">{field("Generic Name", "genericName", { placeholder: "e.g. Acetaminophen" })}</div>
      {field("Category *", "category", { placeholder: "e.g. Analgesic" })}
      {field("Manufacturer", "manufacturer", { placeholder: "e.g. Sun Pharma" })}
      {field("Unit *", "unit", { placeholder: "e.g. Tablet, ml" })}
      {field("Price per Unit (₹)", "pricePerUnit", { type: "number", placeholder: "0" })}
      {!hideStock && field("Initial Stock", "stock", { type: "number", placeholder: "0" })}
      {field("Low Stock Threshold", "lowStockThreshold", { type: "number", placeholder: "10" })}
      <div className="col-span-2">
        {field("Expiry Date *", "expiryDate", { type: "date" })}
      </div>
      {error && <p className="col-span-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
