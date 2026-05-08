"use client";

import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import {
  Pill, X, Loader2, RefreshCw, AlertCircle, Package,
  CheckSquare, Square,
} from "lucide-react";

interface MedItem {
  name: string; dosage: string; frequency: string;
  duration: string; instructions: string;
  stockStatus: "IN_STOCK" | "LOW" | "OUT_OF_STOCK";
  stock: number; category: string | null;
}

interface RxItem {
  _id: string; diagnosis: string; icdCode: string | null;
  specialInstructions: string;
  pharmacyStatus: "PENDING" | "PARTIAL" | "FULFILLED";
  dispensedMedicines: string[]; dispensingNote: string;
  dispensedAt: string | null; createdAt: string;
  patient: { _id: string; name: string; phone: string | null };
  doctor: { name: string };
  medicines: MedItem[];
}

interface SubMed {
  _id: string; name: string; genericName: string | null;
  stock: number; unit: string; pricePerUnit: number;
}

const STATUS_CFG = {
  PENDING:   { label: "Pending",   cls: "bg-blue-100 text-blue-700" },
  PARTIAL:   { label: "Partial",   cls: "bg-amber-100 text-amber-700" },
  FULFILLED: { label: "Fulfilled", cls: "bg-green-100 text-green-700" },
};
const STOCK_CFG = {
  IN_STOCK:     { label: "In Stock",    cls: "bg-green-100 text-green-700" },
  LOW:          { label: "Low Stock",   cls: "bg-amber-100 text-amber-700" },
  OUT_OF_STOCK: { label: "Out of Stock",cls: "bg-red-100 text-red-700" },
};
const TABS = ["ALL", "PENDING", "PARTIAL", "FULFILLED"] as const;

export default function PrescriptionQueue() {
  const [rxList, setRxList]       = useState<RxItem[]>([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState<string>("ALL");
  const [selected, setSelected]   = useState<RxItem | null>(null);
  const [checked, setChecked]     = useState<Set<string>>(new Set());
  const [note, setNote]           = useState("");
  const [dispensing, setDispensing] = useState(false);
  const [subModal, setSubModal]   = useState<{
    open: boolean; medName: string; category: string | null;
    subs: SubMed[]; loading: boolean;
  }>({ open: false, medName: "", category: null, subs: [], loading: false });

  const load = useCallback(() => {
    setLoading(true);
    const url = filter !== "ALL"
      ? `/api/pharmacy/prescriptions?status=${filter}`
      : "/api/pharmacy/prescriptions";
    fetch(url)
      .then((r) => r.ok ? r.json() : [])
      .then(setRxList)
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  function openDetail(rx: RxItem) {
    setSelected(rx);
    setChecked(new Set(rx.dispensedMedicines));
    setNote(rx.dispensingNote ?? "");
  }

  function toggleCheck(name: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  }

  async function dispense(names: string[]) {
    if (!selected || names.length === 0) return;
    setDispensing(true);
    try {
      const res = await fetch(`/api/pharmacy/prescriptions/${selected._id}/dispense`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medicineNames: names, note }),
      });
      if (res.ok) {
        const upd = await res.json();
        setRxList((prev) =>
          prev.map((r) => r._id === selected._id
            ? { ...r, pharmacyStatus: upd.pharmacyStatus, dispensedMedicines: upd.dispensedMedicines, dispensedAt: upd.dispensedAt }
            : r
          )
        );
        setSelected((prev) => prev
          ? { ...prev, pharmacyStatus: upd.pharmacyStatus, dispensedMedicines: upd.dispensedMedicines }
          : null
        );
        setChecked(new Set(upd.dispensedMedicines));
      }
    } finally {
      setDispensing(false);
    }
  }

  async function openSubstitute(med: MedItem) {
    setSubModal({ open: true, medName: med.name, category: med.category, subs: [], loading: true });
    const res = await fetch(`/api/pharmacy/medicines?category=${encodeURIComponent(med.category ?? "")}`);
    const data: SubMed[] = res.ok ? await res.json() : [];
    setSubModal((p) => ({ ...p, subs: data.filter((m) => m.name.toLowerCase() !== med.name.toLowerCase()), loading: false }));
  }

  const tabCount = (t: string) =>
    t === "ALL" ? rxList.length : rxList.filter((r) => r.pharmacyStatus === t).length;

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-gray-50">
      {/* Queue list */}
      <div className={`flex flex-col bg-white ${selected ? "w-80 shrink-0 border-r border-gray-100" : "flex-1 max-w-2xl mx-auto"} overflow-hidden`}>
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Pill className="w-4 h-4 text-blue-500" />
          <h1 className="text-base font-bold text-gray-900 flex-1">Prescription Queue</h1>
          <button onClick={load} className="p-1.5 text-gray-400 hover:text-gray-600 rounded">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Status tabs */}
        <div className="flex gap-1 px-4 py-2.5 border-b border-gray-50 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => { setFilter(t); setSelected(null); }}
              className={`px-3 py-1 text-xs rounded-full font-medium whitespace-nowrap transition-colors ${
                filter === t ? "bg-blue-600 text-white" : "text-gray-500 hover:bg-gray-100"
              }`}
            >
              {t === "ALL" ? "All" : STATUS_CFG[t as keyof typeof STATUS_CFG].label} ({tabCount(t)})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
            </div>
          ) : rxList.length === 0 ? (
            <p className="py-12 text-center text-sm text-gray-400">No prescriptions found</p>
          ) : (
            rxList.map((rx) => {
              const s = STATUS_CFG[rx.pharmacyStatus];
              const oos = rx.medicines.filter((m) => m.stockStatus === "OUT_OF_STOCK").length;
              return (
                <button
                  key={rx._id}
                  onClick={() => openDetail(rx)}
                  className={`w-full text-left px-5 py-4 hover:bg-gray-50 transition-colors ${
                    selected?._id === rx._id ? "bg-blue-50" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-900 truncate">{rx.patient.name}</p>
                      <p className="text-xs text-gray-500">Dr. {rx.doctor.name}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {rx.medicines.length} medicine{rx.medicines.length !== 1 ? "s" : ""}
                        {rx.dispensedMedicines.length > 0 && ` · ${rx.dispensedMedicines.length} dispensed`}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>
                      <span className="text-xs text-gray-400">{format(new Date(rx.createdAt), "dd MMM, h:mm a")}</span>
                    </div>
                  </div>
                  {oos > 0 && (
                    <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />{oos} out of stock
                    </p>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="flex-1 overflow-y-auto bg-white border-l border-gray-100">
          {/* Sticky header */}
          <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-3 z-10">
            <div className="flex-1 min-w-0">
              <p className="font-bold text-gray-900">{selected.patient.name}</p>
              <p className="text-xs text-gray-500">
                Dr. {selected.doctor.name} · {format(new Date(selected.createdAt), "dd MMM yyyy, h:mm a")}
              </p>
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${STATUS_CFG[selected.pharmacyStatus].cls}`}>
              {STATUS_CFG[selected.pharmacyStatus].label}
            </span>
            <button
              onClick={() => setSelected(null)}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-w-2xl">
            {/* Diagnosis */}
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Diagnosis</p>
              <p className="text-sm text-gray-900">
                {selected.diagnosis}{selected.icdCode ? ` (${selected.icdCode})` : ""}
              </p>
              {selected.specialInstructions && (
                <p className="text-xs text-gray-500 mt-1.5">Note: {selected.specialInstructions}</p>
              )}
            </div>

            {/* Medicines */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-700">Medicines</p>
                <p className="text-xs text-gray-400">{checked.size} of {selected.medicines.length} selected</p>
              </div>
              <div className="space-y-2">
                {selected.medicines.map((med) => {
                  const isChecked    = checked.has(med.name);
                  const dispensed    = selected.dispensedMedicines.includes(med.name);
                  const st           = STOCK_CFG[med.stockStatus];
                  return (
                    <div
                      key={med.name}
                      className={`border rounded-xl p-4 transition-colors ${
                        isChecked ? "border-blue-200 bg-blue-50" : "border-gray-100 bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => !dispensed && toggleCheck(med.name)}
                          className={`mt-0.5 shrink-0 ${dispensed ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          {isChecked
                            ? <CheckSquare className="w-4 h-4 text-blue-600" />
                            : <Square className="w-4 h-4 text-gray-300" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-gray-900">{med.name}</p>
                            <span className={`text-xs px-1.5 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                            {dispensed && (
                              <span className="text-xs px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">Dispensed</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {med.dosage} · {med.frequency} · {med.duration}
                          </p>
                          {med.instructions && (
                            <p className="text-xs text-gray-400 mt-0.5">{med.instructions}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-0.5">Stock: {med.stock} units</p>
                        </div>
                        {med.stockStatus === "OUT_OF_STOCK" && (
                          <button
                            onClick={() => openSubstitute(med)}
                            className="text-xs text-blue-600 hover:text-blue-800 font-medium shrink-0 whitespace-nowrap"
                          >
                            Find Substitute
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">
                Dispensing Note (optional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note about partial dispensing or substitutions..."
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {/* Actions */}
            {selected.pharmacyStatus !== "FULFILLED" && (
              <div className="flex gap-3 pb-6">
                <button
                  onClick={() => dispense([...checked])}
                  disabled={dispensing || checked.size === 0}
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {dispensing && <Loader2 className="w-4 h-4 animate-spin" />}
                  Dispense Selected ({checked.size})
                </button>
                <button
                  onClick={() => {
                    const allNames = selected.medicines.map((m) => m.name);
                    setChecked(new Set(allNames));
                    dispense(allNames);
                  }}
                  disabled={dispensing}
                  className="flex-1 bg-green-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Dispense All
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Substitute modal */}
      {subModal.open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[75vh] flex flex-col shadow-xl">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3">
              <Package className="w-4 h-4 text-blue-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm">Find Substitute</p>
                <p className="text-xs text-gray-400 truncate">
                  Alternatives for {subModal.medName}
                  {subModal.category ? ` · ${subModal.category}` : ""}
                </p>
              </div>
              <button
                onClick={() => setSubModal((p) => ({ ...p, open: false }))}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {subModal.loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
                </div>
              ) : subModal.subs.length === 0 ? (
                <p className="text-center text-sm text-gray-400 py-8">
                  No alternatives found in this category
                </p>
              ) : (
                <div className="space-y-2">
                  {subModal.subs.map((s) => (
                    <div key={s._id} className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{s.name}</p>
                        {s.genericName && <p className="text-xs text-gray-400">{s.genericName}</p>}
                        <p className="text-xs text-gray-500 mt-0.5">
                          {s.stock} {s.unit} in stock · ₹{s.pricePerUnit}/{s.unit}
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                        s.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      }`}>
                        {s.stock > 0 ? "Available" : "Out of Stock"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
