"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { ChevronDown, ChevronUp, Pill, Printer, Loader2, AlertCircle } from "lucide-react";

interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface Prescription {
  _id: string;
  diagnosis: string;
  icdCode: string | null;
  medicines: Medicine[];
  specialInstructions: string;
  createdAt: string;
}

export default function PrescriptionsTab({
  patientId,
  patientName,
}: {
  patientId: string;
  patientName: string;
}) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`/api/doctor/patients/${patientId}/prescriptions`)
      .then((r) => r.json())
      .then(setPrescriptions)
      .catch(() => setError("Could not load prescriptions."))
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-600 text-sm py-4"><AlertCircle className="w-4 h-4" />{error}</div>;
  if (!prescriptions.length) return <p className="text-sm text-gray-400 italic py-6 text-center">No prescriptions issued.</p>;

  function toggle(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function printPrescription(p: Prescription) {
    const meds = p.medicines
      .map(
        (m, i) =>
          `<tr style="border-bottom:1px solid #e5e7eb">
            <td style="padding:6px 8px">${i + 1}</td>
            <td style="padding:6px 8px;font-weight:500">${m.name}</td>
            <td style="padding:6px 8px">${m.dosage}</td>
            <td style="padding:6px 8px">${m.frequency}</td>
            <td style="padding:6px 8px">${m.duration}</td>
            <td style="padding:6px 8px">${m.instructions ?? ""}</td>
          </tr>`
      )
      .join("");

    const html = `<!DOCTYPE html><html><head><title>Prescription</title>
      <style>body{font-family:sans-serif;padding:32px;color:#111}table{width:100%;border-collapse:collapse}th{background:#f3f4f6;text-align:left;padding:8px;font-size:12px}td{font-size:13px}h2{margin:0}p{margin:4px 0}</style>
      </head><body>
      <h2>Prescription</h2>
      <p style="margin-top:8px"><strong>Patient:</strong> ${patientName}</p>
      <p><strong>Date:</strong> ${format(parseISO(p.createdAt), "dd MMM yyyy")}</p>
      <p><strong>Diagnosis:</strong> ${p.icdCode ? `[${p.icdCode}] ` : ""}${p.diagnosis}</p>
      <br/>
      <table><thead><tr><th>#</th><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>
      <tbody>${meds}</tbody></table>
      ${p.specialInstructions ? `<p style="margin-top:16px"><strong>Special Instructions:</strong> ${p.specialInstructions}</p>` : ""}
      </body></html>`;

    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.print();
  }

  return (
    <div className="space-y-3">
      {prescriptions.map((p) => {
        const isOpen = !!expanded[p._id];
        return (
          <div key={p._id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <button
              onClick={() => toggle(p._id)}
              className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                <Pill className="w-4 h-4 text-purple-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm truncate">
                  {p.icdCode && <span className="text-blue-500 mr-1.5">[{p.icdCode}]</span>}
                  {p.diagnosis}
                </p>
                <p className="text-xs text-gray-400">{format(parseISO(p.createdAt), "dd MMM yyyy")} · {p.medicines.length} medicine{p.medicines.length !== 1 ? "s" : ""}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); printPrescription(p); }}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors shrink-0"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>

            {isOpen && (
              <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-gray-400 border-b border-gray-100">
                        <th className="text-left pb-2 font-medium pr-4">Medicine</th>
                        <th className="text-left pb-2 font-medium pr-4">Dosage</th>
                        <th className="text-left pb-2 font-medium pr-4">Frequency</th>
                        <th className="text-left pb-2 font-medium pr-4">Duration</th>
                        <th className="text-left pb-2 font-medium">Instructions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {p.medicines.map((m, i) => (
                        <tr key={i}>
                          <td className="py-1.5 pr-4 font-medium text-gray-800">{m.name}</td>
                          <td className="py-1.5 pr-4 text-gray-600">{m.dosage}</td>
                          <td className="py-1.5 pr-4 text-gray-600">{m.frequency}</td>
                          <td className="py-1.5 pr-4 text-gray-600">{m.duration}</td>
                          <td className="py-1.5 text-gray-500">{m.instructions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {p.specialInstructions && (
                  <p className="mt-3 text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="font-medium">Special instructions:</span> {p.specialInstructions}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
