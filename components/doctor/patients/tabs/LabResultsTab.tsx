"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  ChevronDown, ChevronUp, FlaskConical, Loader2, AlertCircle, LinkIcon,
} from "lucide-react";

interface ResultValue {
  parameter: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: string;
}

interface LabTest {
  _id: string;
  testName: string;
  priority: string;
  status: string;
  resultFlag: string | null;
  resultValues: ResultValue[];
  reportUrl: string | null;
  notes: string;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:    "bg-yellow-100 text-yellow-700",
  PROCESSING: "bg-blue-100 text-blue-700",
  COMPLETED:  "bg-green-100 text-green-700",
  CANCELLED:  "bg-gray-100 text-gray-500",
};

const FLAG_COLORS: Record<string, string> = {
  NORMAL:   "bg-green-50 text-green-700",
  ABNORMAL: "bg-orange-50 text-orange-700",
  CRITICAL: "bg-red-50 text-red-700",
};

export default function LabResultsTab({ patientId }: { patientId: string }) {
  const [labs, setLabs] = useState<LabTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`/api/doctor/patients/${patientId}/labs`)
      .then((r) => r.json())
      .then(setLabs)
      .catch(() => setError("Could not load lab results."))
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-600 text-sm py-4"><AlertCircle className="w-4 h-4" />{error}</div>;
  if (!labs.length) return <p className="text-sm text-gray-400 italic py-6 text-center">No lab tests ordered.</p>;

  function toggle(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-3">
      {labs.map((lab) => {
        const isOpen = !!expanded[lab._id];
        return (
          <div key={lab._id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <button
              onClick={() => toggle(lab._id)}
              className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
                <FlaskConical className="w-4 h-4 text-teal-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm">{lab.testName}</p>
                <p className="text-xs text-gray-400">{format(parseISO(lab.createdAt), "dd MMM yyyy")}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {lab.resultFlag && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${FLAG_COLORS[lab.resultFlag] ?? "bg-gray-100 text-gray-600"}`}>
                    {lab.resultFlag}
                  </span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[lab.status] ?? "bg-gray-100"}`}>
                  {lab.status}
                </span>
                {lab.priority === "URGENT" && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-600">URGENT</span>
                )}
                {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-gray-100 px-4 pb-4 pt-3">
                {lab.resultValues.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-gray-400 border-b border-gray-100">
                          <th className="text-left pb-2 font-medium pr-4">Parameter</th>
                          <th className="text-left pb-2 font-medium pr-4">Value</th>
                          <th className="text-left pb-2 font-medium pr-4">Unit</th>
                          <th className="text-left pb-2 font-medium pr-4">Reference Range</th>
                          <th className="text-left pb-2 font-medium">Flag</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {lab.resultValues.map((rv, i) => (
                          <tr key={i} className="py-1.5">
                            <td className="py-1.5 pr-4 text-gray-700">{rv.parameter}</td>
                            <td className="py-1.5 pr-4 font-medium text-gray-900">{rv.value}</td>
                            <td className="py-1.5 pr-4 text-gray-500">{rv.unit}</td>
                            <td className="py-1.5 pr-4 text-gray-500">{rv.referenceRange}</td>
                            <td className="py-1.5">
                              {rv.flag && (
                                <span className={`px-1.5 py-0.5 rounded-full text-xs ${FLAG_COLORS[rv.flag] ?? "bg-gray-100"}`}>
                                  {rv.flag}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic">No result values entered yet.</p>
                )}

                {lab.notes && (
                  <p className="mt-3 text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                    <span className="font-medium">Notes:</span> {lab.notes}
                  </p>
                )}

                {lab.reportUrl && (
                  <a
                    href={lab.reportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-3 text-xs text-blue-600 hover:underline"
                  >
                    <LinkIcon className="w-3.5 h-3.5" /> View Report
                  </a>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
