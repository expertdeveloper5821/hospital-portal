"use client";

import { format, parseISO } from "date-fns";
import { Loader2, FileText } from "lucide-react";
import type { VitalsRecord } from "../PatientCareClient";

interface Props {
  records: VitalsRecord[];
  loading: boolean;
}

export default function DoctorNotesTab({ records, loading }: Props) {
  const notesRecords = records.filter((r) => r.diagnosis || r.notes);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
      </div>
    );
  }

  if (!notesRecords.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <FileText className="w-8 h-8 text-gray-200" />
        <p className="text-sm text-gray-400">No notes or diagnoses recorded yet</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4">
      {notesRecords.map((r) => (
        <div key={r._id} className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-gray-400">
              {format(parseISO(r.createdAt), "dd MMM yyyy, HH:mm")}
            </span>
          </div>

          {r.diagnosis && (
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Diagnosis</p>
              <p className="text-sm text-gray-900">{r.diagnosis}</p>
            </div>
          )}

          {r.notes && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Notes</p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{r.notes}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
