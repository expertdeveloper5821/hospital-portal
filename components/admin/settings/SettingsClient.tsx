"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, CheckCircle, Upload, X, Building2, Phone, Mail, Globe, MapPin, Tag } from "lucide-react";

interface Settings {
  hospitalName: string; tagline: string; address: string;
  phone: string; email: string; website: string; logo: string | null;
}

const DEFAULT: Settings = {
  hospitalName: "City Hospital", tagline: "Caring for your health",
  address: "", phone: "", email: "", website: "", logo: null,
};

export default function SettingsClient() {
  const [form, setForm]       = useState<Settings>(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [saved, setSaved]     = useState(false);
  const [error, setError]     = useState("");
  const fileRef               = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setForm({ ...DEFAULT, ...d }); })
      .finally(() => setLoading(false));
  }, []);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError("Logo must be under 2 MB"); return; }
    const reader = new FileReader();
    reader.onload = () => set("logo", reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    setError(""); setSaved(false); setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) setSaved(true);
      else { const d = await res.json(); setError(d.error ?? "Save failed"); }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Hospital Settings</h1>

      {/* Logo */}
      <Section title="Logo">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden bg-gray-50 shrink-0">
            {form.logo ? (
              <img src={form.logo} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <Building2 className="w-8 h-8 text-gray-300" />
            )}
          </div>
          <div className="space-y-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <Upload className="w-4 h-4" />
              Upload Logo
            </button>
            {form.logo && (
              <button
                onClick={() => set("logo", null)}
                className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-700"
              >
                <X className="w-3 h-3" />
                Remove
              </button>
            )}
            <p className="text-xs text-gray-400">PNG, JPG or SVG. Max 2 MB.</p>
          </div>
        </div>
      </Section>

      {/* Identity */}
      <Section title="Hospital Identity">
        <div className="space-y-4">
          <Field icon={Building2} label="Hospital Name" value={form.hospitalName} onChange={(v) => set("hospitalName", v)} placeholder="City Hospital" />
          <Field icon={Tag} label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} placeholder="Caring for your health" />
        </div>
      </Section>

      {/* Contact */}
      <Section title="Contact Information">
        <div className="space-y-4">
          <Field icon={MapPin} label="Address" value={form.address} onChange={(v) => set("address", v)} placeholder="123 Medical Street, City, State 000000" />
          <div className="grid grid-cols-2 gap-4">
            <Field icon={Phone} label="Phone" value={form.phone} onChange={(v) => set("phone", v)} placeholder="+91 98765 43210" type="tel" />
            <Field icon={Mail} label="Email" value={form.email} onChange={(v) => set("email", v)} placeholder="info@hospital.com" type="email" />
          </div>
          <Field icon={Globe} label="Website" value={form.website} onChange={(v) => set("website", v)} placeholder="https://hospital.com" type="url" />
        </div>
      </Section>

      {/* Preview */}
      {(form.hospitalName || form.logo) && (
        <Section title="Print Header Preview">
          <div className="border border-gray-200 rounded-xl p-4 flex items-center gap-4 bg-white">
            {form.logo && (
              <img src={form.logo} alt="Logo" className="w-12 h-12 object-contain" />
            )}
            <div>
              <p className="font-bold text-gray-900">{form.hospitalName || "Hospital Name"}</p>
              {form.tagline && <p className="text-xs text-gray-500">{form.tagline}</p>}
              {form.address && <p className="text-xs text-gray-400">{form.address}</p>}
              {(form.phone || form.email) && (
                <p className="text-xs text-gray-400">
                  {[form.phone, form.email].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          </div>
        </Section>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      {saved && (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <CheckCircle className="w-4 h-4" />Settings saved successfully
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}Save Settings
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5">
      <p className="text-sm font-semibold text-gray-700 mb-4">{title}</p>
      {children}
    </div>
  );
}

function Field({
  icon: Icon, label, value, onChange, placeholder, type = "text",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1">{label}</label>
      <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
        <Icon className="w-4 h-4 text-gray-400 shrink-0" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 text-sm outline-none bg-transparent placeholder:text-gray-300"
        />
      </div>
    </div>
  );
}
