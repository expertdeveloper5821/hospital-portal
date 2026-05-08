"use client";

import { useState } from "react";
import {
  X, ChevronLeft, ChevronRight, User, MapPin, Heart,
  Check, Loader2, AlertCircle, Plus,
} from "lucide-react";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDERS      = ["MALE", "FEMALE", "OTHER"];
const COMMON_ALLERGIES = ["Penicillin","Aspirin","Ibuprofen","Sulfa drugs","Latex","Peanuts","Shellfish","Eggs","Milk","Contrast dye"];
const COMMON_CONDITIONS = ["Diabetes","Hypertension","Asthma","Heart Disease","Hypothyroidism","COPD","Arthritis","Epilepsy","Cancer","Kidney Disease"];

interface CreatedResult {
  name: string;
  email: string;
  phone: string;
  tempPassword: string;
}

interface Props {
  onClose: () => void;
  onCreated: (result: CreatedResult) => void;
}

export default function RegisterPatientPanel({ onClose, onCreated }: Props) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Personal
  const [name, setName]             = useState("");
  const [email, setEmail]           = useState("");
  const [phone, setPhone]           = useState("");
  const [dob, setDob]               = useState("");
  const [gender, setGender]         = useState("");
  const [bloodGroup, setBloodGroup] = useState("");

  // Step 2: Address + Emergency
  const [street, setStreet]           = useState("");
  const [city, setCity]               = useState("");
  const [state, setState]             = useState("");
  const [pincode, setPincode]         = useState("");
  const [ecName, setEcName]           = useState("");
  const [ecPhone, setEcPhone]         = useState("");
  const [ecRelation, setEcRelation]   = useState("");

  // Step 3: Medical
  const [allergies, setAllergies]         = useState<string[]>([]);
  const [conditions, setConditions]       = useState<string[]>([]);
  const [customAllergy, setCustomAllergy] = useState("");
  const [customCond, setCustomCond]       = useState("");

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  }

  function addCustom(list: string[], setList: (v: string[]) => void, val: string, setVal: (v: string) => void) {
    const v = val.trim();
    if (v && !list.includes(v)) setList([...list, v]);
    setVal("");
  }

  function validateStep1() {
    if (!name.trim()) return "Name is required";
    if (!email.trim() || !email.includes("@")) return "Valid email is required";
    if (!phone.trim() || phone.length < 10) return "Valid phone is required";
    if (!dob) return "Date of birth is required";
    if (!gender) return "Gender is required";
    if (!bloodGroup) return "Blood group is required";
    return "";
  }

  function validateStep2() {
    if (!street.trim() || !city.trim() || !state.trim() || !pincode.trim()) return "Complete address is required";
    if (!ecName.trim() || !ecPhone.trim() || !ecRelation.trim()) return "Emergency contact details are required";
    return "";
  }

  function nextStep() {
    const err = step === 1 ? validateStep1() : step === 2 ? validateStep2() : "";
    if (err) { setError(err); return; }
    setError("");
    setStep((s) => s + 1);
  }

  async function submit() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/reception/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), email: email.trim(), phone: phone.trim(),
          dob, gender, bloodGroup,
          address: { street: street.trim(), city: city.trim(), state: state.trim(), pincode: pincode.trim() },
          emergencyContact: { name: ecName.trim(), phone: ecPhone.trim(), relation: ecRelation.trim() },
          allergies, chronicConditions: conditions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Registration failed");
      onCreated(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const STEPS = [
    { n: 1, label: "Personal",  Icon: User },
    { n: 2, label: "Address",   Icon: MapPin },
    { n: 3, label: "Medical",   Icon: Heart },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-lg bg-white flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Register New Patient</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 px-6 py-4 border-b border-gray-50">
          {STEPS.map(({ n, label, Icon }, i) => (
            <div key={n} className="flex items-center">
              <div className={`flex items-center gap-2 text-sm ${step === n ? "text-blue-600 font-medium" : step > n ? "text-green-600" : "text-gray-400"}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${step === n ? "bg-blue-600 text-white" : step > n ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"}`}>
                  {step > n ? <Check className="w-3.5 h-3.5" /> : n}
                </div>
                <span className="hidden sm:inline">{label}</span>
              </div>
              {i < STEPS.length - 1 && <div className={`w-8 h-px mx-2 ${step > n ? "bg-green-300" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {/* ── Step 1: Personal ── */}
          {step === 1 && (
            <>
              <Field label="Full Name *">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" className={INPUT} />
              </Field>
              <Field label="Email Address *">
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@example.com" className={INPUT} />
              </Field>
              <Field label="Phone Number *">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className={INPUT} />
              </Field>
              <Field label="Date of Birth *">
                <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} max={new Date().toISOString().split("T")[0]} className={INPUT} />
              </Field>
              <Field label="Gender *">
                <div className="flex gap-2">
                  {GENDERS.map((g) => (
                    <button key={g} type="button" onClick={() => setGender(g)}
                      className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${gender === g ? "border-blue-600 bg-blue-50 text-blue-700 font-medium" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                      {g.charAt(0) + g.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Blood Group *">
                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_GROUPS.map((bg) => (
                    <button key={bg} type="button" onClick={() => setBloodGroup(bg)}
                      className={`py-1.5 text-sm rounded-lg border transition-colors ${bloodGroup === bg ? "border-red-500 bg-red-50 text-red-700 font-semibold" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                      {bg}
                    </button>
                  ))}
                </div>
              </Field>
            </>
          )}

          {/* ── Step 2: Address + Emergency ── */}
          {step === 2 && (
            <>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Address</p>
              <Field label="Street *">
                <input value={street} onChange={(e) => setStreet(e.target.value)} placeholder="123, Main Street" className={INPUT} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="City *">
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Mumbai" className={INPUT} />
                </Field>
                <Field label="State *">
                  <input value={state} onChange={(e) => setState(e.target.value)} placeholder="Maharashtra" className={INPUT} />
                </Field>
              </div>
              <Field label="Pincode *">
                <input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="400001" className={INPUT} />
              </Field>

              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-2">Emergency Contact</p>
              <Field label="Contact Name *">
                <input value={ecName} onChange={(e) => setEcName(e.target.value)} placeholder="Jane Doe" className={INPUT} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Phone *">
                  <input value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} placeholder="+91 98765 43210" className={INPUT} />
                </Field>
                <Field label="Relation *">
                  <input value={ecRelation} onChange={(e) => setEcRelation(e.target.value)} placeholder="Spouse, Parent…" className={INPUT} />
                </Field>
              </div>
            </>
          )}

          {/* ── Step 3: Medical ── */}
          {step === 3 && (
            <>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Known Allergies</p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {COMMON_ALLERGIES.map((a) => (
                    <button key={a} type="button" onClick={() => toggleItem(allergies, setAllergies, a)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${allergies.includes(a) ? "bg-red-50 border-red-300 text-red-700" : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"}`}>
                      {a}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={customAllergy} onChange={(e) => setCustomAllergy(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCustom(allergies, setAllergies, customAllergy, setCustomAllergy)}
                    placeholder="Add custom allergy…" className={`${INPUT} flex-1`} />
                  <button type="button" onClick={() => addCustom(allergies, setAllergies, customAllergy, setCustomAllergy)}
                    className="px-3 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {allergies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {allergies.map((a) => (
                      <span key={a} className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        {a}
                        <button onClick={() => setAllergies(allergies.filter((i) => i !== a))}><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Chronic Conditions</p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {COMMON_CONDITIONS.map((c) => (
                    <button key={c} type="button" onClick={() => toggleItem(conditions, setConditions, c)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${conditions.includes(c) ? "bg-amber-50 border-amber-300 text-amber-700" : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"}`}>
                      {c}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={customCond} onChange={(e) => setCustomCond(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addCustom(conditions, setConditions, customCond, setCustomCond)}
                    placeholder="Add custom condition…" className={`${INPUT} flex-1`} />
                  <button type="button" onClick={() => addCustom(conditions, setConditions, customCond, setCustomCond)}
                    className="px-3 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {conditions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {conditions.map((c) => (
                      <span key={c} className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                        {c}
                        <button onClick={() => setConditions(conditions.filter((i) => i !== c))}><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-between">
          <button onClick={step === 1 ? onClose : () => { setError(""); setStep((s) => s - 1); }}
            className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
            <ChevronLeft className="w-4 h-4" /> {step === 1 ? "Cancel" : "Back"}
          </button>
          {step < 3 ? (
            <button onClick={nextStep}
              className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={submit} disabled={saving}
              className="flex items-center gap-1.5 text-sm px-5 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {saving ? "Registering…" : "Register Patient"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const INPUT = "w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
