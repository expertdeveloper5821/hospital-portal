"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Loader2, User, X } from "lucide-react";
import { differenceInYears, parseISO } from "date-fns";

export interface PatientResult {
  _id: string; name: string; email: string;
  phone: string | null; profilePhoto: string | null;
  dob: string | null; bloodGroup: string | null; gender: string | null;
}

interface Props {
  onSelect: (patient: PatientResult | null) => void;
  value?: PatientResult | null;
  placeholder?: string;
  className?: string;
}

export default function PatientSearchCombobox({ onSelect, value, placeholder = "Search patient by name, email or phone…", className }: Props) {
  const [query, setQuery]           = useState("");
  const [results, setResults]       = useState<PatientResult[]>([]);
  const [loading, setLoading]       = useState(false);
  const [open, setOpen]             = useState(false);
  const containerRef                = useRef<HTMLDivElement>(null);
  const debounceRef                 = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (query.length < 2) { setResults([]); setOpen(false); return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/reception/patients/search?q=${encodeURIComponent(query)}`);
        if (res.ok) { setResults(await res.json()); setOpen(true); }
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  function select(patient: PatientResult) {
    onSelect(patient);
    setQuery("");
    setOpen(false);
  }

  function clear() {
    onSelect(null);
    setQuery("");
    setResults([]);
  }

  if (value) {
    const age = value.dob ? differenceInYears(new Date(), parseISO(value.dob)) : null;
    return (
      <div className={`flex items-center gap-3 border border-blue-200 bg-blue-50 rounded-xl px-3 py-2.5 ${className ?? ""}`}>
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">{value.name}</p>
          <p className="text-xs text-gray-500">
            {value.email}
            {age !== null ? ` · ${age}y` : ""}
            {value.bloodGroup ? ` · ${value.bloodGroup}` : ""}
          </p>
        </div>
        <button onClick={clear} className="p-1 text-gray-400 hover:text-red-500 rounded">
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative ${className ?? ""}`}>
      <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 bg-white">
        {loading ? <Loader2 className="w-4 h-4 text-gray-400 shrink-0 animate-spin" /> : <Search className="w-4 h-4 text-gray-400 shrink-0" />}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="flex-1 text-sm outline-none bg-transparent placeholder:text-gray-400"
          onFocus={() => results.length > 0 && setOpen(true)}
        />
      </div>

      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-50 max-h-64 overflow-y-auto">
          {results.map((p) => {
            const age = p.dob ? differenceInYears(new Date(), parseISO(p.dob)) : null;
            return (
              <button
                key={p._id}
                onClick={() => select(p)}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 text-left transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {p.email}
                    {p.phone ? ` · ${p.phone}` : ""}
                    {age !== null ? ` · ${age}y` : ""}
                    {p.bloodGroup ? ` · ${p.bloodGroup}` : ""}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {open && !loading && results.length === 0 && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-50 px-4 py-3 text-sm text-gray-400 text-center">
          No patients found
        </div>
      )}
    </div>
  );
}
