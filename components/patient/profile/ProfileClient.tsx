"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, X, CheckCircle } from "lucide-react";

interface ProfileData {
  name: string; email: string; phone: string; profilePhoto: string | null;
  dob: string | null; gender: string | null; bloodGroup: string | null;
  address: { street: string; city: string; state: string; pincode: string } | null;
  emergencyContact: { name: string; phone: string; relation: string } | null;
  allergies: string[]; chronicConditions: string[];
}

const BLOOD_GROUPS = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const GENDERS      = ["MALE","FEMALE","OTHER"];

const COMMON_ALLERGIES   = ["Penicillin","Aspirin","Ibuprofen","Peanuts","Shellfish","Latex","Sulfa drugs","Eggs","Milk"];
const COMMON_CONDITIONS  = ["Diabetes","Hypertension","Asthma","Heart Disease","Thyroid Disorder","Arthritis","Depression","Anxiety"];

export default function ProfileClient() {
  const [data, setData]         = useState<ProfileData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [error, setError]       = useState("");
  const [pwError, setPwError]   = useState("");
  const [pwSaved, setPwSaved]   = useState(false);
  const [oldPw, setOldPw]       = useState("");
  const [newPw, setNewPw]       = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  // Tag inputs
  const [allergyInput, setAllergyInput]       = useState("");
  const [conditionInput, setConditionInput]   = useState("");

  useEffect(() => {
    fetch("/api/patient/profile")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        if (d) setData({
          ...d,
          allergies:         d.allergies ?? [],
          chronicConditions: d.chronicConditions ?? [],
          address: d.address ?? { street: "", city: "", state: "", pincode: "" },
          emergencyContact: d.emergencyContact ?? { name: "", phone: "", relation: "" },
        });
      })
      .finally(() => setLoading(false));
  }, []);

  function update<K extends keyof ProfileData>(key: K, value: ProfileData[K]) {
    setData((p) => p ? { ...p, [key]: value } : null);
  }

  function updateAddr(key: string, val: string) {
    setData((p) => p ? { ...p, address: { ...(p.address ?? { street:"",city:"",state:"",pincode:"" }), [key]: val } } : null);
  }

  function updateEmergency(key: string, val: string) {
    setData((p) => p ? { ...p, emergencyContact: { ...(p.emergencyContact ?? { name:"",phone:"",relation:"" }), [key]: val } } : null);
  }

  function addTag(field: "allergies" | "chronicConditions", val: string) {
    if (!val.trim() || !data) return;
    if (!data[field].includes(val.trim())) update(field, [...data[field], val.trim()]);
    if (field === "allergies") setAllergyInput(""); else setConditionInput("");
  }

  function removeTag(field: "allergies" | "chronicConditions", val: string) {
    if (!data) return;
    update(field, data[field].filter((t) => t !== val));
  }

  async function handleSave() {
    if (!data) return;
    setError(""); setSaved(false); setSaving(true);
    try {
      const res = await fetch("/api/patient/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name, phone: data.phone,
          dob: data.dob, gender: data.gender, bloodGroup: data.bloodGroup,
          address: data.address, emergencyContact: data.emergencyContact,
          allergies: data.allergies, chronicConditions: data.chronicConditions,
        }),
      });
      if (res.ok) setSaved(true);
      else { const d = await res.json(); setError(d.error ?? "Save failed"); }
    } finally {
      setSaving(false);
    }
  }

  async function handlePassword() {
    setPwError(""); setPwSaved(false);
    if (!oldPw || !newPw || !confirmPw) { setPwError("All password fields are required"); return; }
    if (newPw !== confirmPw) { setPwError("New passwords do not match"); return; }
    if (newPw.length < 8) { setPwError("Password must be at least 8 characters"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/patient/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword: oldPw, newPassword: newPw }),
      });
      if (res.ok) { setPwSaved(true); setOldPw(""); setNewPw(""); setConfirmPw(""); }
      else { const d = await res.json(); setPwError(d.error ?? "Password change failed"); }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>;
  if (!data)   return <p className="text-center text-sm text-gray-400 py-16">Failed to load profile</p>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold text-gray-900">My Profile</h1>

      {/* Personal Info */}
      <Section title="Personal Information">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Full Name" value={data.name} onChange={(v) => update("name", v)} colSpan={2} />
          <Field label="Email" value={data.email} onChange={() => {}} disabled colSpan={2} />
          <Field label="Phone" value={data.phone} onChange={(v) => update("phone", v)} />
          <Field label="Date of Birth" value={data.dob ? data.dob.split("T")[0] : ""} onChange={(v) => update("dob", v)} type="date" />
          <SelectField
            label="Gender" value={data.gender ?? ""}
            onChange={(v) => update("gender", v)}
            options={GENDERS}
          />
          <SelectField
            label="Blood Group" value={data.bloodGroup ?? ""}
            onChange={(v) => update("bloodGroup", v)}
            options={BLOOD_GROUPS}
          />
        </div>
      </Section>

      {/* Address */}
      <Section title="Address">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Street" value={data.address?.street ?? ""} onChange={(v) => updateAddr("street", v)} colSpan={2} />
          <Field label="City"    value={data.address?.city ?? ""}    onChange={(v) => updateAddr("city", v)} />
          <Field label="State"   value={data.address?.state ?? ""}   onChange={(v) => updateAddr("state", v)} />
          <Field label="Pincode" value={data.address?.pincode ?? ""} onChange={(v) => updateAddr("pincode", v)} />
        </div>
      </Section>

      {/* Emergency Contact */}
      <Section title="Emergency Contact">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name"     value={data.emergencyContact?.name ?? ""}     onChange={(v) => updateEmergency("name", v)} />
          <Field label="Phone"    value={data.emergencyContact?.phone ?? ""}    onChange={(v) => updateEmergency("phone", v)} />
          <Field label="Relation" value={data.emergencyContact?.relation ?? ""} onChange={(v) => updateEmergency("relation", v)} />
        </div>
      </Section>

      {/* Allergies */}
      <Section title="Allergies">
        <TagInput
          tags={data.allergies}
          input={allergyInput}
          onInput={setAllergyInput}
          onAdd={() => addTag("allergies", allergyInput)}
          onRemove={(t) => removeTag("allergies", t)}
          suggestions={COMMON_ALLERGIES}
          placeholder="Add an allergy..."
          tagClass="bg-red-50 text-red-700"
        />
      </Section>

      {/* Chronic Conditions */}
      <Section title="Chronic Conditions">
        <TagInput
          tags={data.chronicConditions}
          input={conditionInput}
          onInput={setConditionInput}
          onAdd={() => addTag("chronicConditions", conditionInput)}
          onRemove={(t) => removeTag("chronicConditions", t)}
          suggestions={COMMON_CONDITIONS}
          placeholder="Add a condition..."
          tagClass="bg-amber-50 text-amber-700"
        />
      </Section>

      {/* Save button */}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <CheckCircle className="w-4 h-4" />Profile saved successfully
        </div>
      )}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}Save Profile
      </button>

      {/* Change Password */}
      <Section title="Change Password">
        <div className="space-y-3">
          <Field label="Current Password" value={oldPw}     onChange={setOldPw}     type="password" />
          <Field label="New Password"     value={newPw}     onChange={setNewPw}     type="password" />
          <Field label="Confirm Password" value={confirmPw} onChange={setConfirmPw} type="password" />
          {pwError && <p className="text-xs text-red-600">{pwError}</p>}
          {pwSaved && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="w-4 h-4" />Password changed successfully
            </div>
          )}
          <button
            onClick={handlePassword}
            disabled={saving}
            className="w-full border border-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}Update Password
          </button>
        </div>
      </Section>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5">
      <p className="text-sm font-semibold text-gray-700 mb-4">{title}</p>
      {children}
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", disabled, colSpan,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; disabled?: boolean; colSpan?: number;
}) {
  return (
    <div className={colSpan === 2 ? "col-span-2" : ""}>
      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${disabled ? "bg-gray-50 text-gray-400 cursor-not-allowed" : ""}`}
      />
    </div>
  );
}

function SelectField({
  label, value, onChange, options,
}: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
      >
        <option value="">Select...</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function TagInput({
  tags, input, onInput, onAdd, onRemove, suggestions, placeholder, tagClass,
}: {
  tags: string[]; input: string; onInput: (v: string) => void;
  onAdd: () => void; onRemove: (t: string) => void;
  suggestions: string[]; placeholder: string; tagClass: string;
}) {
  const remaining = suggestions.filter((s) => !tags.includes(s));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span key={t} className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${tagClass}`}>
            {t}
            <button onClick={() => onRemove(t)}><X className="w-2.5 h-2.5" /></button>
          </span>
        ))}
        {tags.length === 0 && <span className="text-xs text-gray-400">None added</span>}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => onInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAdd()}
          placeholder={placeholder}
          className="flex-1 border border-gray-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button onClick={onAdd} className="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200">
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {remaining.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {remaining.map((s) => (
            <button
              key={s}
              onClick={() => onRemove("")} // type-check trick
              onClickCapture={(e) => { e.stopPropagation(); onInput(s); onAdd(); }}
              className="text-xs px-2 py-0.5 rounded-full border border-gray-200 text-gray-500 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
