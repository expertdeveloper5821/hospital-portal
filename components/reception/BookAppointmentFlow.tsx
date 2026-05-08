"use client";

import { useEffect, useRef, useState } from "react";
import {
  X, ChevronLeft, ChevronRight, Search, User, Building2,
  Stethoscope, Calendar, Check, Loader2, AlertCircle,
  IndianRupee, Clock, UserPlus, Footprints,
} from "lucide-react";
import { format, parseISO, differenceInYears } from "date-fns";

// ── Types ────────────────────────────────────────────────────────────────────

interface PatientResult {
  _id: string; name: string; email: string; phone: string | null;
  profilePhoto: string | null; dob: string | null; bloodGroup: string | null;
}

interface Department { _id: string; name: string; }

interface DoctorResult {
  _id: string; userId: string; name: string; profilePhoto: string | null;
  specialization: string; consultationFee: number;
  departmentId: string; departmentName: string;
  availability: { day: string; slots: string[] }[];
}

interface SlotResult { allSlots: string[]; available: string[]; booked: string[]; }

interface Props {
  onClose: () => void;
  onBooked: (summary: string) => void;
  initialType?: "SCHEDULED" | "WALK_IN";
}

const STEP_LABELS = ["Patient","Department","Doctor","Date & Slot","Confirm"];

const DEPT_ICONS: Record<string, string> = {
  "Cardiology": "❤️", "Orthopedics": "🦴", "Neurology": "🧠",
  "Pediatrics": "👶", "Gynecology": "🌸", "Dermatology": "🩺",
  "Ophthalmology": "👁️", "ENT": "👂", "Psychiatry": "🧘",
  "Radiology": "📡", "Oncology": "🎗️", "Urology": "💊",
  "General Medicine": "🏥", "General Surgery": "🔬", "Emergency": "🚨",
  "Dentistry": "🦷", "Physiotherapy": "💪", "Nephrology": "🫘",
};

export default function BookAppointmentFlow({ onClose, onBooked, initialType = "SCHEDULED" }: Props) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Patient
  const [patientQuery, setPatientQuery]     = useState("");
  const [patientResults, setPatientResults] = useState<PatientResult[]>([]);
  const [searching, setSearching]           = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientResult | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Step 2: Department
  const [departments, setDepartments]       = useState<Department[]>([]);
  const [selectedDept, setSelectedDept]     = useState<Department | null>(null);

  // Step 3: Doctor
  const [doctors, setDoctors]               = useState<DoctorResult[]>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorResult | null>(null);

  // Step 4: Date + Slot
  const [apptDate, setApptDate]             = useState(() => new Date().toISOString().split("T")[0]);
  const [slots, setSlots]                   = useState<SlotResult>({ allSlots: [], available: [], booked: [] });
  const [slotsLoading, setSlotsLoading]     = useState(false);
  const [selectedSlot, setSelectedSlot]     = useState("");

  // Step 5: Confirm
  const [reason, setReason]                 = useState("");
  const [type, setType]                     = useState<"SCHEDULED"|"WALK_IN">(initialType);

  // ── Fetch departments on mount ──────────────────────────────────────────

  useEffect(() => {
    fetch("/api/admin/departments")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setDepartments(Array.isArray(data) ? data : data.departments ?? []))
      .catch(() => {});
  }, []);

  // ── Patient search debounce ─────────────────────────────────────────────

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (patientQuery.length < 2) { setPatientResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/reception/patients/search?q=${encodeURIComponent(patientQuery)}`);
        setPatientResults(res.ok ? await res.json() : []);
      } finally {
        setSearching(false);
      }
    }, 300);
  }, [patientQuery]);

  // ── Fetch doctors when dept selected ───────────────────────────────────

  useEffect(() => {
    if (!selectedDept) return;
    setDoctorsLoading(true);
    setSelectedDoctor(null);
    fetch(`/api/reception/doctors?department=${selectedDept._id}`)
      .then((r) => r.ok ? r.json() : [])
      .then(setDoctors)
      .catch(() => setDoctors([]))
      .finally(() => setDoctorsLoading(false));
  }, [selectedDept]);

  // ── Fetch slots when doctor or date changes ─────────────────────────────

  useEffect(() => {
    if (!selectedDoctor || !apptDate) return;
    setSlotsLoading(true);
    setSelectedSlot("");
    fetch(`/api/reception/slots?doctorId=${selectedDoctor.userId}&date=${apptDate}`)
      .then((r) => r.ok ? r.json() : { allSlots: [], available: [], booked: [] })
      .then(setSlots)
      .catch(() => setSlots({ allSlots: [], available: [], booked: [] }))
      .finally(() => setSlotsLoading(false));
  }, [selectedDoctor, apptDate]);

  // ── Navigation ──────────────────────────────────────────────────────────

  function validateStep(): string {
    if (step === 1 && !selectedPatient) return "Select a patient to continue.";
    if (step === 2 && !selectedDept)    return "Select a department.";
    if (step === 3 && !selectedDoctor)  return "Select a doctor.";
    if (step === 4 && !selectedSlot)    return "Select an available time slot.";
    return "";
  }

  function next() {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError("");
    setStep((s) => s + 1);
  }

  function back() {
    setError("");
    setStep((s) => s - 1);
  }

  async function confirm() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/reception/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId:    selectedPatient!._id,
          doctorId:     selectedDoctor!.userId,
          departmentId: selectedDept!._id,
          date:         apptDate,
          timeSlot:     selectedSlot,
          type,
          reason:       reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Booking failed");
      onBooked(`Appointment booked for ${selectedPatient!.name} on ${format(parseISO(apptDate), "dd MMM yyyy")} at ${selectedSlot}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function getAge(dob: string | null) {
    if (!dob) return null;
    return differenceInYears(new Date(), parseISO(dob));
  }

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />

      <div className="w-full max-w-xl bg-white flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Book Appointment</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {/* Step pills */}
        <div className="px-6 py-3 border-b border-gray-50 flex items-center gap-1 overflow-x-auto">
          {STEP_LABELS.map((label, i) => {
            const n = i + 1;
            return (
              <div key={n} className="flex items-center shrink-0">
                <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${step === n ? "bg-blue-600 text-white font-medium" : step > n ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {step > n && <Check className="w-3 h-3" />}
                  {label}
                </div>
                {i < STEP_LABELS.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-gray-300 mx-0.5" />}
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {/* ── Step 1: Patient ── */}
          {step === 1 && (
            <>
              {selectedPatient ? (
                <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-800 font-semibold text-sm">
                    {selectedPatient.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{selectedPatient.name}</p>
                    <p className="text-xs text-gray-500">{selectedPatient.email} · {selectedPatient.phone}</p>
                  </div>
                  <button onClick={() => setSelectedPatient(null)} className="text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      value={patientQuery}
                      onChange={(e) => setPatientQuery(e.target.value)}
                      placeholder="Search by name, email or phone…"
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />}
                  </div>

                  {patientResults.length > 0 && (
                    <div className="border border-gray-100 rounded-xl overflow-hidden">
                      {patientResults.map((p) => (
                        <button key={p._id} onClick={() => { setSelectedPatient(p); setPatientQuery(""); setPatientResults([]); }}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-0 text-left">
                          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-medium text-xs shrink-0">
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{p.name}</p>
                            <p className="text-xs text-gray-500">{p.phone ?? p.email}{p.bloodGroup ? ` · ${p.bloodGroup}` : ""}{p.dob ? ` · ${getAge(p.dob)} yrs` : ""}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {patientQuery.length >= 2 && !searching && patientResults.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">No patients found. <span className="text-blue-600 cursor-pointer hover:underline" onClick={onClose}>Register new patient</span></p>
                  )}
                </>
              )}
            </>
          )}

          {/* ── Step 2: Department ── */}
          {step === 2 && (
            <div className="grid grid-cols-2 gap-3">
              {departments.map((d) => (
                <button key={d._id} onClick={() => setSelectedDept(d)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-colors text-center ${selectedDept?._id === d._id ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-gray-200 bg-white"}`}>
                  <span className="text-2xl">{DEPT_ICONS[d.name] ?? "🏥"}</span>
                  <span className={`text-sm font-medium ${selectedDept?._id === d._id ? "text-blue-700" : "text-gray-700"}`}>{d.name}</span>
                </button>
              ))}
              {departments.length === 0 && <p className="col-span-2 text-center text-sm text-gray-400 py-8">Loading departments…</p>}
            </div>
          )}

          {/* ── Step 3: Doctor ── */}
          {step === 3 && (
            <>
              {doctorsLoading && <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>}
              {!doctorsLoading && doctors.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-8">No doctors available in this department.</p>
              )}
              <div className="space-y-3">
                {doctors.map((doc) => (
                  <button key={doc._id} onClick={() => setSelectedDoctor(doc)}
                    className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-colors ${selectedDoctor?._id === doc._id ? "border-blue-600 bg-blue-50" : "border-gray-100 hover:border-gray-200 bg-white"}`}>
                    <div className="w-11 h-11 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-semibold text-sm shrink-0 overflow-hidden">
                      {doc.profilePhoto ? <img src={doc.profilePhoto} alt={doc.name} className="w-full h-full object-cover" /> : doc.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{doc.name}</p>
                      <p className="text-xs text-gray-500">{doc.specialization}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-gray-900 flex items-center gap-0.5">
                        <IndianRupee className="w-3.5 h-3.5" />{doc.consultationFee}
                      </p>
                      <p className="text-xs text-gray-400">per visit</p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ── Step 4: Date + Slot ── */}
          {step === 4 && (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Appointment Date</label>
                <input
                  type="date"
                  value={apptDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setApptDate(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">Available Slots</label>
                {slotsLoading ? (
                  <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-gray-400" /></div>
                ) : slots.allSlots.length === 0 ? (
                  <p className="text-sm text-gray-400 py-4 text-center">No slots configured for {format(parseISO(apptDate), "EEEE")}.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {slots.allSlots.map((s) => {
                      const isBooked    = slots.booked.includes(s);
                      const isAvailable = slots.available.includes(s);
                      const isSelected  = selectedSlot === s;
                      return (
                        <button key={s} disabled={isBooked} onClick={() => setSelectedSlot(s)}
                          className={`py-2 text-sm rounded-lg border-2 transition-colors ${
                            isSelected  ? "border-blue-600 bg-blue-600 text-white" :
                            isBooked    ? "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed" :
                                          "border-gray-200 text-gray-700 hover:border-blue-400"
                          }`}>
                          <span className="flex items-center justify-center gap-1">
                            <Clock className="w-3 h-3" /> {s}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── Step 5: Confirm ── */}
          {step === 5 && (
            <>
              {/* Confirmation card */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3 text-sm">
                <SummaryRow icon={<User className="w-4 h-4 text-blue-500" />} label="Patient" value={selectedPatient!.name} sub={selectedPatient!.phone ?? selectedPatient!.email} />
                <SummaryRow icon={<Building2 className="w-4 h-4 text-purple-500" />} label="Department" value={selectedDept!.name} />
                <SummaryRow icon={<Stethoscope className="w-4 h-4 text-teal-500" />} label="Doctor" value={selectedDoctor!.name} sub={selectedDoctor!.specialization} />
                <SummaryRow icon={<Calendar className="w-4 h-4 text-orange-500" />} label="Date & Time" value={format(parseISO(apptDate), "dd MMM yyyy")} sub={selectedSlot} />
                <SummaryRow icon={<IndianRupee className="w-4 h-4 text-green-500" />} label="Fee" value={`₹${selectedDoctor!.consultationFee}`} />
              </div>

              {/* Type toggle */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Appointment Type</label>
                <div className="flex gap-2">
                  {(["SCHEDULED","WALK_IN"] as const).map((t) => (
                    <button key={t} type="button" onClick={() => setType(t)}
                      className={`flex items-center gap-1.5 text-sm flex-1 justify-center py-2 rounded-lg border-2 transition-colors ${type === t ? "border-blue-600 bg-blue-50 text-blue-700 font-medium" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}>
                      {t === "SCHEDULED" ? <Calendar className="w-3.5 h-3.5" /> : <Footprints className="w-3.5 h-3.5" />}
                      {t === "WALK_IN" ? "Walk-in" : "Scheduled"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reason for Visit (optional)</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe the reason for visit…"
                  rows={3}
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-between">
          <button onClick={step === 1 ? onClose : back}
            className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
            <ChevronLeft className="w-4 h-4" /> {step === 1 ? "Cancel" : "Back"}
          </button>
          {step < 5 ? (
            <button onClick={next}
              className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={confirm} disabled={saving}
              className="flex items-center gap-1.5 text-sm px-5 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {saving ? "Booking…" : "Confirm Appointment"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">{icon}</div>
      <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="font-medium text-gray-900">{value}{sub && <span className="text-gray-500 font-normal ml-2 text-xs">{sub}</span>}</p>
      </div>
    </div>
  );
}
