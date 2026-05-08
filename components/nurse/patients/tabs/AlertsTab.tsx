"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Bell, AlertTriangle, Send, Plus, X, Loader2, CheckCircle } from "lucide-react";

interface SentAlert {
  id: string; reason: string; sentAt: Date; success: boolean;
}

interface ComplaintEntry {
  id: string; text: string; enteredAt: Date;
}

export default function AlertsTab({
  patientId,
  patientName,
}: {
  patientId: string;
  patientName: string;
}) {
  const [alertReason, setAlertReason]     = useState("");
  const [sending, setSending]             = useState(false);
  const [sentAlerts, setSentAlerts]       = useState<SentAlert[]>([]);
  const [alertError, setAlertError]       = useState("");

  const [complaintText, setComplaintText] = useState("");
  const [complaints, setComplaints]       = useState<ComplaintEntry[]>([]);
  const [showComplaintForm, setShowComplaintForm] = useState(false);

  const QUICK_REASONS = [
    "Patient unresponsive",
    "Severe chest pain",
    "Difficulty breathing",
    "Sudden drop in SpO₂",
    "High fever — 39°C+",
    "Seizure activity",
  ];

  async function sendAlert(reason: string) {
    if (!reason.trim()) return;
    setAlertError("");
    setSending(true);
    const id = crypto.randomUUID();
    try {
      const res = await fetch(`/api/nurse/patients/${patientId}/alert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      setSentAlerts((prev) => [
        { id, reason: reason.trim(), sentAt: new Date(), success: res.ok },
        ...prev,
      ]);
      if (res.ok) {
        setAlertReason("");
      } else {
        const d = await res.json();
        setAlertError(d.error ?? "Failed to send alert");
      }
    } catch {
      setSentAlerts((prev) => [
        { id, reason: reason.trim(), sentAt: new Date(), success: false },
        ...prev,
      ]);
      setAlertError("Network error — could not send alert");
    } finally {
      setSending(false);
    }
  }

  function addComplaint() {
    if (!complaintText.trim()) return;
    setComplaints((prev) => [
      { id: crypto.randomUUID(), text: complaintText.trim(), enteredAt: new Date() },
      ...prev,
    ]);
    setComplaintText("");
    setShowComplaintForm(false);
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Critical alert section */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-red-50 bg-red-50 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <p className="text-sm font-semibold text-red-800">Alert Doctor</p>
          <span className="text-xs text-red-600 ml-auto">Creates critical notification</span>
        </div>

        <div className="p-5 space-y-4">
          {/* Quick reason buttons */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Quick reasons</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  onClick={() => setAlertReason(r)}
                  className={`text-xs px-3 py-1.5 rounded-xl border transition-colors ${
                    alertReason === r
                      ? "bg-red-100 border-red-300 text-red-800 font-medium"
                      : "border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Custom reason */}
          <div>
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">
              Custom reason
            </label>
            <textarea
              rows={2}
              value={alertReason}
              onChange={(e) => setAlertReason(e.target.value)}
              placeholder="Describe the emergency or concern..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
          </div>

          {alertError && <p className="text-xs text-red-600">{alertError}</p>}

          <button
            onClick={() => sendAlert(alertReason)}
            disabled={sending || !alertReason.trim()}
            className="w-full bg-red-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Critical Alert to Doctor
          </button>
        </div>
      </div>

      {/* Sent alerts log */}
      {sentAlerts.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
            <Bell className="w-4 h-4 text-gray-400" />
            <p className="text-sm font-semibold text-gray-700">Alerts Sent This Session</p>
          </div>
          <div className="divide-y divide-gray-50">
            {sentAlerts.map((a) => (
              <div key={a.id} className="px-5 py-3 flex items-start gap-3">
                {a.success
                  ? <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                  : <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">{a.reason}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{format(a.sentAt, "HH:mm")}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                  a.success ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                }`}>
                  {a.success ? "Sent" : "Failed"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Complaint log */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-400" />
          <p className="text-sm font-semibold text-gray-700">Patient Complaint Log</p>
          <button
            onClick={() => setShowComplaintForm((p) => !p)}
            className="ml-auto flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            <Plus className="w-3.5 h-3.5" />Add
          </button>
        </div>

        {showComplaintForm && (
          <div className="px-5 py-4 border-b border-gray-50 bg-blue-50 space-y-3">
            <textarea
              rows={2}
              value={complaintText}
              onChange={(e) => setComplaintText(e.target.value)}
              placeholder="Enter patient complaint or observation..."
              className="w-full border border-blue-200 rounded-xl px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-white"
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setShowComplaintForm(false); setComplaintText(""); }}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
              >
                <X className="w-3.5 h-3.5" />Cancel
              </button>
              <button
                onClick={addComplaint}
                disabled={!complaintText.trim()}
                className="flex items-center gap-1 text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
              >
                <Plus className="w-3.5 h-3.5" />Add Entry
              </button>
            </div>
          </div>
        )}

        {complaints.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-gray-400">No complaints logged this session</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {complaints.map((c) => (
              <div key={c.id} className="px-5 py-3 flex items-start gap-3">
                <Bell className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">{c.text}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{format(c.enteredAt, "HH:mm")}</p>
                </div>
                <button
                  onClick={() => setComplaints((prev) => prev.filter((x) => x.id !== c.id))}
                  className="text-gray-300 hover:text-gray-500 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
