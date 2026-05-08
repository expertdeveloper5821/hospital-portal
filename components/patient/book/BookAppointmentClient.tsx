"use client";

import { useEffect, useState } from "react";
import { format, addDays } from "date-fns";
import { Loader2, ChevronRight, ChevronLeft, Star, CheckCircle, Calendar, Clock } from "lucide-react";
import Link from "next/link";

interface Dept   { _id: string; name: string; description: string | null; }
interface Doctor { _id: string; userId: string; name: string; specialization: string; bio: string | null; consultationFee: number; rating: number | null; ratingCount: number; profilePhoto: string | null; departmentId: string; }
interface Slots  { allSlots: string[]; available: string[]; booked: string[]; }
interface BookedAppt { _id: string; date: string; timeSlot: string; departmentName: string; doctorId: string; }

const DEPT_EMOJI: Record<string, string> = {
  Cardiology: "🫀", Neurology: "🧠", Orthopedics: "🦴", Pediatrics: "👶",
  Dermatology: "🩺", Ophthalmology: "👁️", Psychiatry: "🧘", Oncology: "🔬",
  Gynecology: "🌸", Urology: "🫁", Dentistry: "🦷", General: "🏥",
};
function deptEmoji(name: string) {
  for (const [k, v] of Object.entries(DEPT_EMOJI)) {
    if (name.toLowerCase().includes(k.toLowerCase())) return v;
  }
  return "🏥";
}

function Stars({ rating }: { rating: number | null }) {
  if (rating === null) return <span className="text-xs text-gray-400">No ratings yet</span>;
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((i) => (
        <Star key={i} className={`w-3 h-3 ${i <= Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"}`} />
      ))}
      <span className="text-xs text-gray-500 ml-1">{rating.toFixed(1)}</span>
    </span>
  );
}

const MIN_DATE = format(new Date(), "yyyy-MM-dd");
const MAX_DATE = format(addDays(new Date(), 90), "yyyy-MM-dd");

export default function BookAppointmentClient() {
  const [step, setStep]                   = useState(1);
  const [depts, setDepts]                 = useState<Dept[]>([]);
  const [doctors, setDoctors]             = useState<Doctor[]>([]);
  const [slots, setSlots]                 = useState<Slots | null>(null);
  const [selectedDept, setSelectedDept]   = useState<Dept | null>(null);
  const [selectedDoc, setSelectedDoc]     = useState<Doctor | null>(null);
  const [selectedDate, setSelectedDate]   = useState("");
  const [selectedSlot, setSelectedSlot]   = useState("");
  const [reason, setReason]               = useState("");
  const [loading, setLoading]             = useState(false);
  const [slotsLoading, setSlotsLoading]   = useState(false);
  const [booked, setBooked]               = useState<BookedAppt | null>(null);
  const [error, setError]                 = useState("");

  // Step 1: load departments
  useEffect(() => {
    setLoading(true);
    fetch("/api/patient/departments")
      .then((r) => r.ok ? r.json() : [])
      .then(setDepts)
      .finally(() => setLoading(false));
  }, []);

  // Step 2: load doctors when dept selected
  useEffect(() => {
    if (!selectedDept) return;
    setLoading(true);
    fetch(`/api/patient/doctors?department=${selectedDept._id}`)
      .then((r) => r.ok ? r.json() : [])
      .then(setDoctors)
      .finally(() => setLoading(false));
  }, [selectedDept]);

  // Step 3: load slots when date changes
  useEffect(() => {
    if (!selectedDoc || !selectedDate) { setSlots(null); return; }
    setSlotsLoading(true);
    setSelectedSlot("");
    fetch(`/api/patient/slots?doctorId=${selectedDoc.userId}&date=${selectedDate}`)
      .then((r) => r.ok ? r.json() : null)
      .then(setSlots)
      .finally(() => setSlotsLoading(false));
  }, [selectedDoc, selectedDate]);

  async function confirmBooking() {
    if (!selectedDoc || !selectedDate || !selectedSlot || !selectedDept) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/patient/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId:     selectedDoc.userId,
          departmentId: selectedDept._id,
          date:         selectedDate,
          timeSlot:     selectedSlot,
          reason:       reason.trim(),
        }),
      });
      if (res.ok) {
        const appt = await res.json();
        setBooked(appt);
        setStep(5);
      } else {
        const d = await res.json();
        setError(d.error ?? "Booking failed");
      }
    } finally {
      setLoading(false);
    }
  }

  // ── Step indicator ────────────────────────────────────────────────────────
  const STEPS = ["Department", "Doctor", "Date & Time", "Confirm"];

  if (step === 5 && booked) {
    return (
      <div className="max-w-md mx-auto text-center space-y-5 py-12">
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
        <h2 className="text-2xl font-bold text-gray-900">Appointment Booked!</h2>
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-left space-y-3">
          <Row label="Doctor"     value={`Dr. ${selectedDoc?.name}`} />
          <Row label="Department" value={selectedDept?.name ?? ""} />
          <Row label="Date"       value={format(new Date(booked.date), "dd MMM yyyy")} />
          <Row label="Time"       value={booked.timeSlot} />
          {reason && <Row label="Reason" value={reason} />}
          <Row label="Status"     value="Pending Confirmation" badge />
        </div>
        <p className="text-xs text-gray-400">
          You can view or cancel this appointment from My Appointments.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/patient" className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Go to Dashboard
          </Link>
          <button
            onClick={() => { setStep(1); setSelectedDept(null); setSelectedDoc(null); setSelectedDate(""); setSelectedSlot(""); setReason(""); setBooked(null); }}
            className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700"
          >
            Book Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Book an Appointment</h1>
        <p className="text-sm text-gray-400 mt-0.5">Schedule your visit in a few easy steps</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                step > i + 1 ? "bg-green-500 text-white" :
                step === i + 1 ? "bg-blue-600 text-white" :
                "bg-gray-100 text-gray-400"
              }`}>
                {step > i + 1 ? "✓" : i + 1}
              </div>
              <p className={`text-xs mt-1 whitespace-nowrap ${step === i + 1 ? "text-blue-600 font-semibold" : "text-gray-400"}`}>{s}</p>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 mb-4 ${step > i + 1 ? "bg-green-400" : "bg-gray-200"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6">
        {/* STEP 1: Department */}
        {step === 1 && (
          <div>
            <h2 className="text-base font-semibold text-gray-900 mb-4">Choose a Department</h2>
            {loading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {depts.map((d) => (
                  <button
                    key={d._id}
                    onClick={() => { setSelectedDept(d); setStep(2); }}
                    className="flex flex-col items-center gap-2 p-4 border border-gray-100 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-colors text-center"
                  >
                    <span className="text-3xl">{deptEmoji(d.name)}</span>
                    <p className="text-sm font-semibold text-gray-900">{d.name}</p>
                    {d.description && <p className="text-xs text-gray-400 line-clamp-2">{d.description}</p>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Doctor */}
        {step === 2 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => setStep(1)} className="p-1 rounded hover:bg-gray-100 text-gray-400">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-base font-semibold text-gray-900">Choose a Doctor</h2>
              <span className="text-xs text-gray-400 ml-1">— {selectedDept?.name}</span>
            </div>
            {loading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
            ) : doctors.length === 0 ? (
              <p className="text-center text-sm text-gray-400 py-8">No doctors available in this department</p>
            ) : (
              <div className="space-y-3">
                {doctors.map((d) => (
                  <button
                    key={d._id}
                    onClick={() => { setSelectedDoc(d); setStep(3); }}
                    className="w-full flex items-start gap-4 p-4 border border-gray-100 rounded-xl hover:border-blue-200 hover:bg-blue-50 transition-colors text-left"
                  >
                    <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0 text-blue-600 font-bold text-lg">
                      {d.name.split(" ").pop()?.charAt(0) ?? "D"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">Dr. {d.name}</p>
                      <p className="text-xs text-gray-500">{d.specialization}</p>
                      <Stars rating={d.rating} />
                      {d.bio && <p className="text-xs text-gray-400 mt-1 line-clamp-2">{d.bio}</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-blue-600">₹{d.consultationFee}</p>
                      <p className="text-xs text-gray-400">fee</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Date + Slots */}
        {step === 3 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => setStep(2)} className="p-1 rounded hover:bg-gray-100 text-gray-400">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-base font-semibold text-gray-900">Choose Date & Time</h2>
            </div>
            <div className="space-y-4">
              {/* Date picker */}
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">
                  <Calendar className="w-3.5 h-3.5 inline mr-1" />Select Date
                </label>
                <input
                  type="date"
                  min={MIN_DATE}
                  max={MAX_DATE}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Slots */}
              {selectedDate && (
                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-2">
                    <Clock className="w-3.5 h-3.5 inline mr-1" />Available Slots
                  </label>
                  {slotsLoading ? (
                    <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>
                  ) : !slots || slots.allSlots.length === 0 ? (
                    <p className="text-sm text-gray-400 py-2">No slots available on this day</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {slots.allSlots.map((s) => {
                        const isBooked    = slots.booked.includes(s);
                        const isSelected  = selectedSlot === s;
                        return (
                          <button
                            key={s}
                            disabled={isBooked}
                            onClick={() => setSelectedSlot(s)}
                            className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                              isBooked   ? "bg-gray-100 text-gray-300 cursor-not-allowed" :
                              isSelected ? "bg-blue-600 text-white" :
                                           "border border-gray-200 text-gray-700 hover:border-blue-300 hover:bg-blue-50"
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end mt-5">
              <button
                disabled={!selectedDate || !selectedSlot}
                onClick={() => setStep(4)}
                className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Confirm */}
        {step === 4 && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => setStep(3)} className="p-1 rounded hover:bg-gray-100 text-gray-400">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-base font-semibold text-gray-900">Confirm Appointment</h2>
            </div>

            {/* Summary */}
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-2 mb-4">
              <Row label="Department" value={selectedDept?.name ?? ""} />
              <Row label="Doctor"     value={`Dr. ${selectedDoc?.name}`} />
              <Row label="Date"       value={selectedDate ? format(new Date(selectedDate), "EEEE, dd MMM yyyy") : ""} />
              <Row label="Time"       value={selectedSlot} />
              <Row label="Fee"        value={`₹${selectedDoc?.consultationFee}`} />
            </div>

            <div className="mb-5">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">
                Reason for Visit (optional)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe your symptoms or reason for the visit..."
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

            <button
              onClick={confirmBooking}
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirm Booking
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, badge }: { label: string; value: string; badge?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-gray-500">{label}</span>
      {badge
        ? <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{value}</span>
        : <span className="text-sm font-semibold text-gray-900">{value}</span>}
    </div>
  );
}
