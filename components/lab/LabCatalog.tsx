"use client";

import { useEffect, useState } from "react";
import {
  BookOpen, Plus, Pencil, Trash2, Save, X, Loader2,
  AlertTriangle, ChevronDown, ChevronUp, PlusCircle, Hash,
} from "lucide-react";

interface CatalogParam {
  name: string;
  unit: string;
  referenceRange: string;
  min?: number | "";
  max?: number | "";
}

interface CatalogEntry {
  _id: string;
  testName: string;
  description: string;
  parameters: CatalogParam[];
  createdAt: string;
}

const BLANK_PARAM: CatalogParam = { name: "", unit: "", referenceRange: "", min: "", max: "" };

const DEFAULT_TESTS: Omit<CatalogEntry, "_id" | "createdAt">[] = [
  {
    testName: "CBC",
    description: "Complete Blood Count",
    parameters: [
      { name: "WBC",        unit: "×10³/µL", referenceRange: "4.5–11.0",   min: 4.5,  max: 11.0 },
      { name: "RBC",        unit: "×10⁶/µL", referenceRange: "4.5–5.9",    min: 4.5,  max: 5.9  },
      { name: "Hemoglobin", unit: "g/dL",    referenceRange: "13.5–17.5",  min: 13.5, max: 17.5 },
      { name: "Hematocrit", unit: "%",        referenceRange: "41–53",      min: 41,   max: 53   },
      { name: "Platelets",  unit: "×10³/µL", referenceRange: "150–400",    min: 150,  max: 400  },
    ],
  },
  {
    testName: "Lipid Panel",
    description: "Cholesterol and triglycerides",
    parameters: [
      { name: "Total Cholesterol", unit: "mg/dL", referenceRange: "<200",    max: 200  },
      { name: "LDL",               unit: "mg/dL", referenceRange: "<100",    max: 100  },
      { name: "HDL",               unit: "mg/dL", referenceRange: ">40",     min: 40   },
      { name: "Triglycerides",     unit: "mg/dL", referenceRange: "<150",    max: 150  },
    ],
  },
  {
    testName: "Blood Glucose",
    description: "Fasting blood glucose",
    parameters: [
      { name: "Fasting Glucose", unit: "mg/dL", referenceRange: "70–100", min: 70, max: 100 },
    ],
  },
  {
    testName: "LFT",
    description: "Liver Function Test",
    parameters: [
      { name: "ALT (SGPT)", unit: "U/L", referenceRange: "7–56",  min: 7,  max: 56  },
      { name: "AST (SGOT)", unit: "U/L", referenceRange: "10–40", min: 10, max: 40  },
      { name: "Bilirubin",  unit: "mg/dL", referenceRange: "0.1–1.2", min: 0.1, max: 1.2 },
      { name: "Albumin",    unit: "g/dL", referenceRange: "3.5–5.0", min: 3.5, max: 5.0 },
    ],
  },
  {
    testName: "KFT",
    description: "Kidney Function Test",
    parameters: [
      { name: "Creatinine",  unit: "mg/dL", referenceRange: "0.7–1.3",  min: 0.7,  max: 1.3  },
      { name: "BUN",         unit: "mg/dL", referenceRange: "7–20",     min: 7,    max: 20   },
      { name: "Uric Acid",   unit: "mg/dL", referenceRange: "3.5–7.2",  min: 3.5,  max: 7.2  },
    ],
  },
];

export default function LabCatalog() {
  const [entries, setEntries]   = useState<CatalogEntry[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editId, setEditId]     = useState<string | null>(null); // null = new, string = existing
  const [showForm, setShowForm] = useState(false);
  const [seeding, setSeeding]   = useState(false);

  // Form state
  const [formName, setFormName]   = useState("");
  const [formDesc, setFormDesc]   = useState("");
  const [formParams, setFormParams] = useState<CatalogParam[]>([{ ...BLANK_PARAM }]);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError]  = useState("");
  const [deleting, setDeleting]    = useState<string | null>(null);

  useEffect(() => { loadCatalog(); }, []);

  async function loadCatalog() {
    setLoading(true);
    try {
      const res = await fetch("/api/lab/catalog");
      if (!res.ok) throw new Error();
      setEntries(await res.json());
    } catch {
      setError("Could not load catalog.");
    } finally {
      setLoading(false);
    }
  }

  function openNew() {
    setEditId(null);
    setFormName(""); setFormDesc(""); setFormParams([{ ...BLANK_PARAM }]); setFormError("");
    setShowForm(true);
  }

  function openEdit(entry: CatalogEntry) {
    setEditId(entry._id);
    setFormName(entry.testName);
    setFormDesc(entry.description);
    setFormParams(entry.parameters.map((p) => ({ ...p })));
    setFormError("");
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false); setEditId(null); setFormError("");
  }

  function updateParam(idx: number, field: keyof CatalogParam, val: string) {
    setFormParams((prev) => prev.map((p, i) => i === idx ? { ...p, [field]: val } : p));
  }

  function addParam() {
    setFormParams((prev) => [...prev, { ...BLANK_PARAM }]);
  }

  function removeParam(idx: number) {
    setFormParams((prev) => prev.filter((_, i) => i !== idx));
  }

  async function saveForm() {
    if (!formName.trim()) { setFormError("Test name is required"); return; }
    if (formParams.some((p) => !p.name.trim() || !p.unit.trim() || !p.referenceRange.trim())) {
      setFormError("All parameter fields (name, unit, reference range) are required");
      return;
    }
    setFormSaving(true);
    setFormError("");
    try {
      const body = {
        testName:    formName.trim(),
        description: formDesc.trim(),
        parameters:  formParams.map((p) => ({
          name:           p.name.trim(),
          unit:           p.unit.trim(),
          referenceRange: p.referenceRange.trim(),
          min:            p.min !== "" && p.min !== undefined ? Number(p.min) : undefined,
          max:            p.max !== "" && p.max !== undefined ? Number(p.max) : undefined,
        })),
      };

      const res = editId
        ? await fetch(`/api/lab/catalog/${editId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/lab/catalog",            { method: "POST",  headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");

      await loadCatalog();
      cancelForm();
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setFormSaving(false);
    }
  }

  async function deleteEntry(id: string) {
    setDeleting(id);
    try {
      const res = await fetch(`/api/lab/catalog/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      setEntries((prev) => prev.filter((e) => e._id !== id));
    } finally {
      setDeleting(null);
    }
  }

  async function seedDefaults() {
    setSeeding(true);
    for (const t of DEFAULT_TESTS) {
      try {
        await fetch("/api/lab/catalog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(t),
        });
      } catch { /* skip duplicates */ }
    }
    await loadCatalog();
    setSeeding(false);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Test Catalog</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage test parameters and reference ranges.</p>
        </div>
        <div className="flex gap-2">
          {entries.length === 0 && !loading && (
            <button onClick={seedDefaults} disabled={seeding}
              className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 disabled:opacity-50">
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Hash className="w-4 h-4" />}
              Load Defaults
            </button>
          )}
          <button onClick={openNew}
            className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Add Test
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">{editId ? "Edit Test" : "New Test"}</h2>
              <button onClick={cancelForm} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Test Name *</label>
                <input value={formName} onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. CBC, Lipid Panel…"
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                <input value={formDesc} onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Short description…"
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              {/* Parameters */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-gray-600">Parameters *</label>
                  <button onClick={addParam}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                    <PlusCircle className="w-3.5 h-3.5" /> Add Parameter
                  </button>
                </div>

                {/* Header */}
                <div className="grid grid-cols-12 gap-1.5 text-xs text-gray-400 font-medium mb-1 px-1">
                  <span className="col-span-3">Name</span>
                  <span className="col-span-2">Unit</span>
                  <span className="col-span-3">Reference Range</span>
                  <span className="col-span-1">Min</span>
                  <span className="col-span-1">Max</span>
                  <span className="col-span-2" />
                </div>

                <div className="space-y-1.5">
                  {formParams.map((p, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                      <input value={p.name} onChange={(e) => updateParam(idx, "name", e.target.value)}
                        placeholder="Parameter name" className={`col-span-3 ${FINPUT}`} />
                      <input value={p.unit} onChange={(e) => updateParam(idx, "unit", e.target.value)}
                        placeholder="g/dL" className={`col-span-2 ${FINPUT}`} />
                      <input value={p.referenceRange} onChange={(e) => updateParam(idx, "referenceRange", e.target.value)}
                        placeholder="4.5–11.0" className={`col-span-3 ${FINPUT}`} />
                      <input type="number" value={p.min ?? ""} onChange={(e) => updateParam(idx, "min", e.target.value)}
                        placeholder="—" className={`col-span-1 ${FINPUT} text-right`} />
                      <input type="number" value={p.max ?? ""} onChange={(e) => updateParam(idx, "max", e.target.value)}
                        placeholder="—" className={`col-span-1 ${FINPUT} text-right`} />
                      <div className="col-span-2 flex justify-end">
                        {formParams.length > 1 && (
                          <button onClick={() => removeParam(idx)} className="text-gray-300 hover:text-red-400 p-1 rounded">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex justify-between">
              <button onClick={cancelForm} className="text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={saveForm} disabled={formSaving}
                className="flex items-center gap-2 text-sm px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50">
                {formSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {formSaving ? "Saving…" : "Save Test"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Catalog list */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
      ) : entries.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No tests in catalog yet.</p>
          <p className="text-xs mt-1 text-gray-300">Click "Load Defaults" to seed common tests, or add your own.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const isOpen = !!expanded[entry._id];
            return (
              <div key={entry._id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                <button
                  onClick={() => setExpanded((prev) => ({ ...prev, [entry._id]: !prev[entry._id] }))}
                  className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{entry.testName}</p>
                    <p className="text-xs text-gray-400">{entry.description || `${entry.parameters.length} parameter${entry.parameters.length !== 1 ? "s" : ""}`}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEdit(entry)}
                      className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => deleteEntry(entry._id)} disabled={deleting === entry._id}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50">
                      {deleting === entry._id
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100 px-5 pb-4 pt-3">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-gray-400 border-b border-gray-100">
                          <th className="text-left pb-2 font-medium pr-4">Parameter</th>
                          <th className="text-left pb-2 font-medium pr-4">Unit</th>
                          <th className="text-left pb-2 font-medium pr-4">Reference Range</th>
                          <th className="text-left pb-2 font-medium pr-4">Min</th>
                          <th className="text-left pb-2 font-medium">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {entry.parameters.map((p, i) => (
                          <tr key={i}>
                            <td className="py-1.5 pr-4 font-medium text-gray-700">{p.name}</td>
                            <td className="py-1.5 pr-4 text-gray-500">{p.unit}</td>
                            <td className="py-1.5 pr-4 text-gray-500">{p.referenceRange}</td>
                            <td className="py-1.5 pr-4 text-gray-400">{p.min ?? "—"}</td>
                            <td className="py-1.5 text-gray-400">{p.max ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const FINPUT = "w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400";
