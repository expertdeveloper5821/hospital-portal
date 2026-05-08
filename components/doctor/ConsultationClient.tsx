"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import Link from "next/link";
import { ArrowLeft, Printer, Save, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import PatientSummaryCard from "@/components/doctor/consultation/PatientSummaryCard";
import VitalsSection, { type VitalsForm } from "@/components/doctor/consultation/VitalsSection";
import DiagnosisSection, { type DiagnosisForm } from "@/components/doctor/consultation/DiagnosisSection";
import PrescriptionBuilder, { type MedicineRow } from "@/components/doctor/consultation/PrescriptionBuilder";
import LabTestSection, { type LabTestForm, initLabTests } from "@/components/doctor/consultation/LabTestSection";
import ReferralSection, { type ReferralForm } from "@/components/doctor/consultation/ReferralSection";

// ── Types ──────────────────────────────────────────────────────────────────────

interface AppointmentData {
  _id:          string;
  date:         string;
  timeSlot:     string;
  type:         string;
  reason:       string;
  notes:        string;
  status:       string;
  departmentId: string;
}

interface PatientData {
  _id:          string;
  name:         string;
  email:        string;
  profilePhoto: string | null;
  profile: {
    dob:               string;
    gender:            string;
    bloodGroup:        string;
    allergies:         string[];
    chronicConditions: string[];
  } | null;
}

interface HistoryRecord {
  _id:       string;
  diagnosis: string;
  notes:     string;
  vitals:    Record<string, unknown> | null;
  doctor:    string;
  createdAt: string;
}

interface ConsultationData {
  appointment:   AppointmentData;
  patient:       PatientData;
  history:       HistoryRecord[];
  departments:   { _id: string; name: string }[];
  prevVisitCount: number;
  myDepartmentId: string | null;
}

// ── Helper: Print styles ───────────────────────────────────────────────────────

const PRINT_STYLES = `
  @media print {
    .no-print { display: none !important; }
    .print-only { display: block !important; }
    body { -webkit-print-color-adjust: exact; }
  }
  .print-only { display: none; }
`;

// ── Skeleton loader ────────────────────────────────────────────────────────────

function ConsultationSkeleton() {
  return (
    <div className="space-y-4">
      {[180, 140, 160, 200].map((h) => (
        <Skeleton key={h} className={`w-full rounded-xl`} style={{ height: h }} />
      ))}
    </div>
  );
}

// ── History sidebar card ───────────────────────────────────────────────────────

function HistoryCard({ record }: { record: HistoryRecord }) {
  return (
    <div className="p-3 border rounded-lg bg-white text-sm space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-gray-800 truncate">{record.diagnosis || "No diagnosis"}</span>
        <span className="text-xs text-muted-foreground shrink-0">
          {format(new Date(record.createdAt), "d MMM yy")}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">Dr. {record.doctor}</p>
      {record.vitals && (record.vitals as any).bp && (
        <p className="text-xs text-gray-600">BP: {(record.vitals as any).bp}</p>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function ConsultationClient({
  appointmentId,
}: {
  appointmentId: string;
  userName:      string;
}) {
  const router = useRouter();

  // ─ Remote data
  const [data,    setData]    = useState<ConsultationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  // ─ Form state
  const [vitals, setVitals] = useState<VitalsForm>({
    bpSystolic: "", bpDiastolic: "", temperature: "", pulse: "", spo2: "", weight: "", height: "",
  });
  const [diagnosis, setDiagnosis] = useState<DiagnosisForm>({
    icdCode: "", icdLabel: "", notes: "",
  });
  const [medicines,           setMedicines]           = useState<MedicineRow[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [labTests,            setLabTests]            = useState<LabTestForm[]>([]);
  const [referral,            setReferral]            = useState<ReferralForm>({
    departmentId: "", doctorId: "", notes: "",
  });

  // ─ Submission state
  const [submitting, setSubmitting] = useState<"draft" | "complete" | null>(null);
  const [toast,      setToast]      = useState<{ msg: string; ok: boolean } | null>(null);

  // ── Fetch consultation data
  useEffect(() => {
    fetch(`/api/doctor/consultation/${appointmentId}`)
      .then((r) => r.ok ? r.json() : Promise.reject(r.statusText))
      .then((d: ConsultationData) => {
        setData(d);
        setLabTests(initLabTests());
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e));
        setLoading(false);
      });
  }, [appointmentId]);

  // ── Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Submit
  const submit = useCallback(async (isDraft: boolean) => {
    if (!isDraft && !diagnosis.icdCode && !diagnosis.notes.trim()) {
      setToast({ msg: "Diagnosis is required to complete the consultation.", ok: false });
      return;
    }

    setSubmitting(isDraft ? "draft" : "complete");

    const body = {
      vitals,
      diagnosis: diagnosis.notes.trim() || diagnosis.icdLabel || "",
      icdCode:   diagnosis.icdCode,
      notes:     diagnosis.notes.trim(),
      medicines:           medicines.filter((m) => m.name.trim()),
      specialInstructions: specialInstructions.trim(),
      labTests:            labTests.filter((t) => t.checked),
      referral:            referral.departmentId ? referral : null,
      isDraft,
    };

    try {
      const r = await fetch(`/api/doctor/consultation/${appointmentId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await r.json();
      if (!r.ok) {
        setToast({ msg: json.error ?? "Failed to save.", ok: false });
      } else if (isDraft) {
        setToast({ msg: "Draft saved successfully.", ok: true });
      } else {
        router.push("/doctor");
      }
    } catch {
      setToast({ msg: "Network error. Please try again.", ok: false });
    } finally {
      setSubmitting(null);
    }
  }, [appointmentId, vitals, diagnosis, medicines, specialInstructions, labTests, referral, router]);

  // ── Render
  if (loading) return <ConsultationSkeleton />;
  if (error || !data) return (
    <div className="py-20 text-center">
      <p className="text-destructive font-medium mb-3">{error ?? "Appointment not found"}</p>
      <Button asChild variant="outline"><Link href="/doctor">← Back to dashboard</Link></Button>
    </div>
  );

  const { appointment, patient, history, departments, prevVisitCount, myDepartmentId } = data;

  return (
    <>
      <style>{PRINT_STYLES}</style>

      <div className="pb-28"> {/* space for sticky bar */}

        {/* ── Top nav ──────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 mb-6 no-print">
          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
            <Link href="/doctor"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Consultation</h2>
            <p className="text-xs text-muted-foreground">
              {format(new Date(appointment.date), "EEEE, d MMMM yyyy")} · {appointment.timeSlot}
              <Badge variant="secondary" className="ml-2 text-[10px]">{appointment.type}</Badge>
            </p>
          </div>
        </div>

        {/* ── Two-column layout ─────────────────────────────────────────────── */}
        <div className="grid lg:grid-cols-[1fr_280px] gap-6 items-start">

          {/* ── LEFT: form sections ─────────────────────────────────────────── */}
          <div className="space-y-5">

            {/* Section 1 — Patient summary */}
            <PatientSummaryCard
              patientId={patient._id}
              name={patient.name}
              email={patient.email}
              profilePhoto={patient.profilePhoto}
              profile={patient.profile}
              prevVisitCount={prevVisitCount}
              appointmentReason={appointment.reason}
            />

            {/* Section 2 — Vitals */}
            <VitalsSection vitals={vitals} onChange={setVitals} />

            {/* Section 3 — Diagnosis */}
            <DiagnosisSection value={diagnosis} onChange={setDiagnosis} />

            {/* Section 4 — Prescription */}
            <div id="prescription-print">
              <PrescriptionBuilder
                medicines={medicines}
                specialInstructions={specialInstructions}
                onMedicinesChange={setMedicines}
                onSIChange={setSpecialInstructions}
              />
            </div>

            {/* Section 5 — Lab tests */}
            <LabTestSection labTests={labTests} onChange={setLabTests} />

            {/* Section 6 — Referral */}
            <ReferralSection
              value={referral}
              onChange={setReferral}
              departments={departments}
              myDepartmentId={myDepartmentId}
            />
          </div>

          {/* ── RIGHT: sidebar ───────────────────────────────────────────────── */}
          <aside className="space-y-4 no-print lg:sticky lg:top-4">
            {/* Previous visits */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Medical History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {history.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No previous records</p>
                ) : (
                  history.map((r) => <HistoryCard key={r._id} record={r} />)
                )}
              </CardContent>
            </Card>

            {/* Appointment info */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Appointment Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant="secondary" className="text-xs">{appointment.status}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium">{appointment.type}</span>
                </div>
                {appointment.notes && (
                  <p className="text-xs text-muted-foreground pt-1 border-t">{appointment.notes}</p>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>

        {/* ── Print-only prescription ───────────────────────────────────────── */}
        <div className="print-only mt-8">
          <h1 className="text-2xl font-bold mb-1">Prescription</h1>
          <p className="text-sm text-gray-600 mb-4">
            Patient: {patient.name} · {format(new Date(appointment.date), "d MMMM yyyy")}
          </p>
          {diagnosis.icdCode && (
            <p className="text-sm mb-2">
              <strong>Diagnosis:</strong> {diagnosis.icdCode} — {diagnosis.icdLabel || diagnosis.notes}
            </p>
          )}
          {medicines.filter((m) => m.name).length > 0 && (
            <table className="w-full border-collapse text-sm mt-4">
              <thead>
                <tr className="border-b-2 border-gray-900">
                  <th className="text-left py-1">Medicine</th>
                  <th className="text-left py-1">Dosage</th>
                  <th className="text-left py-1">Freq.</th>
                  <th className="text-left py-1">Duration</th>
                  <th className="text-left py-1">Instructions</th>
                </tr>
              </thead>
              <tbody>
                {medicines.filter((m) => m.name).map((m) => (
                  <tr key={m.id} className="border-b border-gray-200">
                    <td className="py-1.5 font-medium">{m.name}</td>
                    <td className="py-1.5">{m.dosage}</td>
                    <td className="py-1.5">{m.frequency}</td>
                    <td className="py-1.5">{m.duration}</td>
                    <td className="py-1.5 text-gray-600">{m.instructions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {specialInstructions && (
            <p className="mt-4 text-sm"><strong>Special Instructions:</strong> {specialInstructions}</p>
          )}
        </div>

      </div>

      {/* ── Toast ─────────────────────────────────────────────────────────────── */}
      {toast && (
        <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg no-print ${toast.ok ? "bg-green-600 text-white" : "bg-destructive text-white"}`}>
          {toast.msg}
        </div>
      )}

      {/* ── Sticky action bar ─────────────────────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg px-6 py-3 flex items-center gap-3 justify-end z-40 no-print">
        <Button
          variant="outline"
          className="gap-2"
          disabled={!!submitting}
          onClick={() => window.print()}
        >
          <Printer className="w-4 h-4" /> Print Prescription
        </Button>

        <Button
          variant="secondary"
          className="gap-2"
          disabled={!!submitting}
          onClick={() => submit(true)}
        >
          {submitting === "draft"
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Save className="w-4 h-4" />
          }
          Save Draft
        </Button>

        <Button
          className="gap-2"
          disabled={!!submitting}
          onClick={() => submit(false)}
        >
          {submitting === "complete"
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <CheckCircle className="w-4 h-4" />
          }
          Complete Consultation
        </Button>
      </div>
    </>
  );
}
