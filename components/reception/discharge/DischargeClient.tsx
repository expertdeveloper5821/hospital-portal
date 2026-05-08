"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import {
  BedDouble, AlertTriangle, CheckCircle, XCircle, Loader2,
  CalendarClock, UserCheck, ClipboardList, ArrowLeft, User,
  IndianRupee,
} from "lucide-react";

interface DischargeData {
  patient: { _id: string; name: string; phone: string | null; email: string } | null;
  bed: { _id: string; ward: string; bedNumber: string; admittedAt: string | null } | null;
  unpaidBills: { _id: string; totalAmount: number; status: string; createdAt: string }[];
  appointmentId: string | null;
  followUpDoctors: { userId: string; name: string; specialization: string }[];
}

export default function DischargeClient({ patientId }: { patientId: string }) {
  const [data, setData]         = useState<DischargeData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [discharged, setDischarged] = useState(false);

  // Form state
  const [condition, setCondition]       = useState("Stable");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpDoc, setFollowUpDoc]   = useState("");

  useEffect(() => {
    fetch(`/api/reception/discharge/${patientId}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setData)
      .catch(() => setError("Could not load discharge info."))
      .finally(() => setLoading(false));
  }, [patientId]);

  async function discharge() {
    if (!condition.trim()) { setError("Condition at discharge is required."); return; }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/reception/discharge/${patientId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          condition:        condition.trim(),
          followUpDate:     followUpDate || null,
          followUpDoctorId: followUpDoc  || null,
          appointmentId:    data?.appointmentId,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Discharge failed");
      setDischarged(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-6 flex items-center gap-2 text-red-600 text-sm">
        <AlertTriangle className="w-4 h-4" /> {error}
      </div>
    );
  }

  if (discharged) {
    return (
      <div className="p-6 max-w-lg mx-auto">
        <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Patient Discharged</h2>
          <p className="text-gray-500 text-sm">{data?.patient?.name} has been successfully discharged.</p>
          {data?.bed && (
            <p className="text-xs text-gray-400 mt-1">
              Bed {data.bed.bedNumber} ({data.bed.ward}) is now available.
            </p>
          )}
          <div className="mt-6 flex gap-3 justify-center">
            <Link href="/reception"
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">
              <ArrowLeft className="w-4 h-4" /> Dashboard
            </Link>
            <Link href={`/reception/billing?patientId=${patientId}`}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm hover:bg-blue-700">
              <IndianRupee className="w-4 h-4" /> Billing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hasPendingBills = (data?.unpaidBills?.length ?? 0) > 0;
  const totalUnpaid = data?.unpaidBills?.reduce((s, b) => s + b.totalAmount, 0) ?? 0;

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/reception" className="text-gray-400 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Discharge Patient</h1>
          {data?.patient && <p className="text-sm text-gray-500 mt-0.5">{data.patient.name}</p>}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Patient card */}
      {data?.patient && (
        <div className="bg-white border border-gray-100 rounded-xl px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold shrink-0">
            {data.patient.name.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-900">{data.patient.name}</p>
            <p className="text-xs text-gray-500">{data.patient.phone ?? data.patient.email}</p>
          </div>
        </div>
      )}

      {/* Bed info */}
      <div className={`bg-white border rounded-xl p-5 ${data?.bed ? "border-gray-100" : "border-amber-100 bg-amber-50"}`}>
        <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <BedDouble className="w-4 h-4 text-blue-500" /> Bed Assignment
        </h2>
        {data?.bed ? (
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Ward</p>
              <p className="font-medium text-gray-900">{data.bed.ward}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Bed Number</p>
              <p className="font-medium text-gray-900">{data.bed.bedNumber}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Admitted</p>
              <p className="font-medium text-gray-900">
                {data.bed.admittedAt ? format(parseISO(data.bed.admittedAt), "dd MMM yyyy") : "—"}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-amber-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> No active bed assignment found for this patient.
          </p>
        )}
      </div>

      {/* Bill settlement */}
      <div className={`bg-white border rounded-xl p-5 ${hasPendingBills ? "border-red-100" : "border-gray-100"}`}>
        <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <IndianRupee className="w-4 h-4 text-green-500" /> Bill Settlement
        </h2>
        {hasPendingBills ? (
          <div>
            <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2.5 mb-3">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Pending dues: ₹{totalUnpaid.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
                <p className="text-xs text-red-600 mt-0.5">{data!.unpaidBills.length} unpaid bill{data!.unpaidBills.length !== 1 ? "s" : ""}. Consider settling before discharge.</p>
              </div>
            </div>
            <Link
              href={`/reception/billing`}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700"
            >
              <IndianRupee className="w-3.5 h-3.5" /> Settle Bills
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2.5">
            <CheckCircle className="w-4 h-4" /> All bills settled. Cleared for discharge.
          </div>
        )}
      </div>

      {/* Discharge form */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-purple-500" /> Discharge Summary
        </h2>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1.5">Condition at Discharge *</label>
          <div className="flex gap-2 mb-2">
            {["Stable", "Improved", "Critical", "Against Medical Advice"].map((c) => (
              <button key={c} type="button" onClick={() => setCondition(c)}
                className={`text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${condition === c ? "border-blue-600 bg-blue-50 text-blue-700 font-medium" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                {c}
              </button>
            ))}
          </div>
          <input
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            placeholder="Or describe condition…"
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5 flex items-center gap-1">
              <CalendarClock className="w-3.5 h-3.5" /> Follow-up Date
            </label>
            <input
              type="date"
              value={followUpDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5 flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5" /> Follow-up Doctor
            </label>
            <select
              value={followUpDoc}
              onChange={(e) => setFollowUpDoc(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">— None —</option>
              {data?.followUpDoctors.map((doc) => (
                <option key={doc.userId} value={doc.userId}>
                  {doc.name} · {doc.specialization}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Discharge button */}
      <button
        onClick={discharge}
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
      >
        {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserCheck className="w-5 h-5" />}
        {submitting ? "Processing Discharge…" : "Confirm Discharge"}
      </button>
    </div>
  );
}
