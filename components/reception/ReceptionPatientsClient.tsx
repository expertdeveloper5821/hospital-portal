"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, User, Phone, Mail, Plus, X } from "lucide-react";
import RegisterPatientPanel from "@/components/reception/RegisterPatientPanel";

interface Patient {
  _id: string;
  name: string;
  email: string;
  phone: string | null;
  profilePhoto: string | null;
  dob: string | null;
  bloodGroup: string | null;
  gender: string | null;
}

function calcAge(dob: string | null) {
  if (!dob) return null;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

export default function ReceptionPatientsClient() {
  const [query, setQuery]       = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading]   = useState(false);
  const [showReg, setShowReg]   = useState(false);

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) { setPatients([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/reception/patients/search?q=${encodeURIComponent(q)}`);
      setPatients(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 300);
    return () => clearTimeout(t);
  }, [query, search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-sm text-muted-foreground">Search and register patients</p>
        </div>
        <button
          onClick={() => setShowReg(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Register Patient
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, or phone…"
          className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2">
            <X className="w-4 h-4 text-gray-400 hover:text-gray-600" />
          </button>
        )}
      </div>

      {/* Results */}
      {query.trim().length < 2 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Search className="w-12 h-12 text-gray-300 mb-3" />
          <p className="font-medium text-gray-500">Search for a patient</p>
          <p className="text-sm text-muted-foreground">Type at least 2 characters</p>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : patients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <User className="w-12 h-12 text-gray-300 mb-3" />
          <p className="font-medium text-gray-500">No patients found</p>
          <p className="text-sm text-muted-foreground mb-4">for &ldquo;{query}&rdquo;</p>
          <button
            onClick={() => setShowReg(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Register New Patient
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {patients.map((p) => {
            const age = calcAge(p.dob);
            return (
              <div
                key={p._id}
                className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
              >
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  {p.profilePhoto ? (
                    <img src={p.profilePhoto} className="w-10 h-10 rounded-full object-cover" alt="" />
                  ) : (
                    <User className="w-5 h-5 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-900">{p.name}</p>
                  <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                    {p.email && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Mail className="w-3 h-3" />{p.email}
                      </span>
                    )}
                    {p.phone && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" />{p.phone}
                      </span>
                    )}
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
                  {p.gender && <span className="px-2 py-0.5 bg-gray-100 rounded-full">{p.gender}</span>}
                  {age !== null && <span className="px-2 py-0.5 bg-gray-100 rounded-full">{age}y</span>}
                  {p.bloodGroup && <span className="px-2 py-0.5 bg-red-50 text-red-600 rounded-full font-medium">{p.bloodGroup}</span>}
                </div>
                <a
                  href={`/reception/billing?patientId=${p._id}`}
                  className="shrink-0 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Billing
                </a>
              </div>
            );
          })}
        </div>
      )}

      {/* Register panel */}
      {showReg && (
        <RegisterPatientPanel
          onClose={() => setShowReg(false)}
          onCreated={() => { setShowReg(false); setQuery(""); }}
        />
      )}
    </div>
  );
}
