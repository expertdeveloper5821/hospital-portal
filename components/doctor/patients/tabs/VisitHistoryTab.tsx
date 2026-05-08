"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import {
  ChevronDown, ChevronUp, Calendar, Clock, Activity, Loader2, AlertCircle,
} from "lucide-react";

interface VisitRecord {
  _id: string;
  date: string;
  timeSlot: string;
  type: string;
  status: string;
  reason: string;
  notes: string;
  record: {
    _id: string;
    vitals: Record<string, string> | null;
    diagnosis: string;
    notes: string;
  } | null;
  prescription: {
    _id: string;
    diagnosis: string;
    icdCode: string | null;
    medicines: { name: string; dosage: string; frequency: string; duration: string }[];
    specialInstructions: string;
  } | null;
}

const STATUS_COLORS: Record<string, string> = {
  COMPLETED:  "bg-green-100 text-green-700",
  SCHEDULED:  "bg-blue-100 text-blue-700",
  CANCELLED:  "bg-red-100 text-red-700",
  NO_SHOW:    "bg-gray-100 text-gray-600",
  IN_PROGRESS:"bg-yellow-100 text-yellow-700",
};

export default function VisitHistoryTab({ patientId }: { patientId: string }) {
  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`/api/doctor/patients/${patientId}/records`)
      .then((r) => r.json())
      .then(setVisits)
      .catch(() => setError("Could not load visit history."))
      .finally(() => setLoading(false));
  }, [patientId]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-600 text-sm py-4"><AlertCircle className="w-4 h-4" />{error}</div>;
  if (!visits.length) return <p className="text-sm text-gray-400 italic py-6 text-center">No visits recorded.</p>;

  function toggle(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-3">
      {visits.map((v) => {
        const isOpen = !!expanded[v._id];
        return (
          <div key={v._id} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            {/* Header */}
            <button
              onClick={() => toggle(v._id)}
              className="w-full flex items-center gap-4 p-4 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 text-blue-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm">
                  {format(parseISO(v.date), "dd MMM yyyy")}
                  {v.timeSlot && <span className="text-gray-400 ml-2 text-xs">· {v.timeSlot}</span>}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {v.type} {v.reason ? `— ${v.reason}` : ""}
                </p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${STATUS_COLORS[v.status] ?? "bg-gray-100 text-gray-600"}`}>
                {v.status}
              </span>
              {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
            </button>

            {/* Expanded details */}
            {isOpen && (
              <div className="border-t border-gray-100 px-4 pb-4 pt-3 space-y-3">
                {/* Vitals */}
                {v.record?.vitals && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1.5 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" /> Vitals
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                      {Object.entries(v.record.vitals).map(([k, val]) =>
                        val ? <span key={k}><span className="text-gray-400">{k}:</span> {val}</span> : null
                      )}
                    </div>
                  </div>
                )}

                {/* Diagnosis */}
                {(v.record?.diagnosis || v.prescription?.diagnosis) && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Diagnosis</p>
                    <p className="text-sm text-gray-700">
                      {v.prescription?.icdCode && (
                        <span className="text-blue-600 mr-1.5">[{v.prescription.icdCode}]</span>
                      )}
                      {v.record?.diagnosis || v.prescription?.diagnosis}
                    </p>
                  </div>
                )}

                {/* Notes */}
                {v.record?.notes && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1">Clinical Notes</p>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">{v.record.notes}</p>
                  </div>
                )}

                {/* Prescription summary */}
                {v.prescription?.medicines?.length ? (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-1.5">Prescription</p>
                    <div className="space-y-1">
                      {v.prescription.medicines.map((m, i) => (
                        <div key={i} className="text-xs text-gray-600 flex gap-2">
                          <span className="font-medium text-gray-800 min-w-[120px]">{m.name}</span>
                          <span>{m.dosage}</span>
                          <span className="text-gray-400">· {m.frequency}</span>
                          {m.duration && <span className="text-gray-400">· {m.duration}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="pt-1">
                  <Link
                    href={`/doctor/consultation/${v._id}`}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View Full Record →
                  </Link>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
