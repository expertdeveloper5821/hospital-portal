"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Search, User, Calendar, Droplets, Clock, Loader2, AlertCircle,
} from "lucide-react";
import { format, differenceInYears, parseISO } from "date-fns";

interface PatientSummary {
  _id: string;
  name: string;
  email: string;
  phone: string;
  profilePhoto: string | null;
  dob: string | null;
  bloodGroup: string | null;
  lastVisit: string | null;
  totalVisits: number;
}

export default function PatientListClient() {
  const [query, setQuery] = useState("");
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchPatients(query), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  useEffect(() => { fetchPatients(""); }, []);

  async function fetchPatients(q: string) {
    setLoading(true);
    setError("");
    try {
      const url = q ? `/api/doctor/patients?q=${encodeURIComponent(q)}` : "/api/doctor/patients";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load patients");
      setPatients(await res.json());
    } catch {
      setError("Could not load patients.");
    } finally {
      setLoading(false);
    }
  }

  function getAge(dob: string | null) {
    if (!dob) return "—";
    return `${differenceInYears(new Date(), parseISO(dob))} yrs`;
  }

  function initials(name: string) {
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Patients</h1>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or phone…"
          className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm mb-4">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {!loading && patients.length === 0 && !error && (
        <div className="text-center py-16 text-gray-400">
          <User className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">{query ? "No patients match your search." : "No patients yet."}</p>
        </div>
      )}

      <div className="grid gap-3">
        {patients.map((p) => (
          <Link
            key={p._id}
            href={`/doctor/patients/${p._id}`}
            className="flex items-center gap-4 bg-white border border-gray-100 rounded-xl p-4 hover:border-blue-200 hover:shadow-sm transition-all"
          >
            {/* Avatar */}
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0 overflow-hidden">
              {p.profilePhoto ? (
                <img src={p.profilePhoto} alt={p.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-blue-700 font-semibold text-sm">{initials(p.name)}</span>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 truncate">{p.name}</p>
              <p className="text-xs text-gray-500 truncate">{p.email}</p>
            </div>

            {/* Meta chips */}
            <div className="hidden sm:flex items-center gap-4 text-xs text-gray-500 shrink-0">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> {getAge(p.dob)}
              </span>
              {p.bloodGroup && (
                <span className="flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-red-400" /> {p.bloodGroup}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {p.lastVisit ? format(parseISO(p.lastVisit), "dd MMM yyyy") : "No visits"}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {p.totalVisits} visit{p.totalVisits !== 1 ? "s" : ""}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
