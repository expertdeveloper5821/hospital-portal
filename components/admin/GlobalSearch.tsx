"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Search, User, Stethoscope, CalendarDays, Loader2, X } from "lucide-react";

interface SearchResult {
  patients:     { _id: string; name: string; email: string; profilePhoto: string | null; href: string }[];
  doctors:      { _id: string; name: string; email: string; profilePhoto: string | null; href: string }[];
  appointments: { _id: string; reason: string; date: string; timeSlot: string; status: string; doctor: string; patient: string; href: string }[];
}

const EMPTY: SearchResult = { patients: [], doctors: [], appointments: [] };

export default function GlobalSearch() {
  const [open, setOpen]     = useState(false);
  const [query, setQuery]   = useState("");
  const [results, setResults] = useState<SearchResult>(EMPTY);
  const [loading, setLoading] = useState(false);
  const inputRef            = useRef<HTMLInputElement>(null);
  const debounceRef         = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router              = useRouter();

  // Cmd+K / Ctrl+K listener
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    else { setQuery(""); setResults(EMPTY); }
  }, [open]);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults(EMPTY); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q)}`);
      if (res.ok) setResults(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  function handleInput(v: string) {
    setQuery(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(v), 300);
  }

  function navigate(href: string) {
    router.push(href);
    setOpen(false);
  }

  const hasResults = results.patients.length > 0 || results.doctors.length > 0 || results.appointments.length > 0;

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-400 border border-gray-200 rounded-xl hover:border-gray-300 hover:text-gray-600 bg-white transition-colors"
      >
        <Search className="w-4 h-4" />
        <span className="hidden lg:inline">Search…</span>
        <kbd className="hidden lg:inline text-[10px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-24 px-4" onClick={() => setOpen(false)}>
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          {loading ? <Loader2 className="w-5 h-5 text-gray-400 animate-spin shrink-0" /> : <Search className="w-5 h-5 text-gray-400 shrink-0" />}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            placeholder="Search patients, doctors, appointments…"
            className="flex-1 text-sm outline-none placeholder:text-gray-400"
          />
          <button onClick={() => setOpen(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto">
          {!hasResults && query.length >= 2 && !loading && (
            <p className="text-sm text-gray-400 text-center py-8">No results for &quot;{query}&quot;</p>
          )}
          {!hasResults && query.length < 2 && (
            <p className="text-xs text-gray-400 text-center py-6">Start typing to search…</p>
          )}

          {results.patients.length > 0 && (
            <Group label="Patients" icon={User} color="text-blue-500">
              {results.patients.map((p) => (
                <ResultRow key={p._id} onClick={() => navigate(p.href)}>
                  <User className="w-4 h-4 text-blue-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{p.name}</p>
                    <p className="text-xs text-gray-400 truncate">{p.email}</p>
                  </div>
                </ResultRow>
              ))}
            </Group>
          )}

          {results.doctors.length > 0 && (
            <Group label="Doctors" icon={Stethoscope} color="text-green-500">
              {results.doctors.map((d) => (
                <ResultRow key={d._id} onClick={() => navigate(d.href)}>
                  <Stethoscope className="w-4 h-4 text-green-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">Dr. {d.name}</p>
                    <p className="text-xs text-gray-400 truncate">{d.email}</p>
                  </div>
                </ResultRow>
              ))}
            </Group>
          )}

          {results.appointments.length > 0 && (
            <Group label="Appointments" icon={CalendarDays} color="text-purple-500">
              {results.appointments.map((a) => (
                <ResultRow key={a._id} onClick={() => navigate(a.href)}>
                  <CalendarDays className="w-4 h-4 text-purple-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{a.reason}</p>
                    <p className="text-xs text-gray-400">
                      {a.patient} → Dr. {a.doctor} · {format(parseISO(a.date as unknown as string), "dd MMM yyyy")} {a.timeSlot}
                    </p>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 shrink-0">{a.status}</span>
                </ResultRow>
              ))}
            </Group>
          )}
        </div>
      </div>
    </div>
  );
}

function Group({ label, icon: Icon, color, children }: { label: string; icon: React.ComponentType<{className?: string}>; color: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 px-4 py-2 bg-gray-50 border-b border-gray-100">
        <Icon className={`w-3.5 h-3.5 ${color}`} />
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
      </div>
      {children}
    </div>
  );
}

function ResultRow({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left border-b border-gray-50 last:border-0 transition-colors">
      {children}
    </button>
  );
}
