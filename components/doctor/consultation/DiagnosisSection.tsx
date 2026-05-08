"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X, Search } from "lucide-react";
import type { ICD10Code } from "@/lib/icd10";

export interface DiagnosisForm {
  icdCode:  string;
  icdLabel: string;
  notes:    string;
}

interface Props {
  value:    DiagnosisForm;
  onChange: (v: DiagnosisForm) => void;
}

export default function DiagnosisSection({ value, onChange }: Props) {
  const [query,    setQuery]    = useState("");
  const [results,  setResults]  = useState<ICD10Code[]>([]);
  const [open,     setOpen]     = useState(false);
  const [fetching, setFetching] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef     = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced ICD search
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!query.trim()) { setResults([]); setOpen(false); return; }

    timerRef.current = setTimeout(async () => {
      setFetching(true);
      try {
        const r = await fetch(`/api/icd-search?q=${encodeURIComponent(query)}`);
        if (r.ok) { setResults(await r.json()); setOpen(true); }
      } finally {
        setFetching(false);
      }
    }, 250);
  }, [query]);

  const selectCode = (code: ICD10Code) => {
    onChange({ ...value, icdCode: code.code, icdLabel: code.label });
    setQuery("");
    setResults([]);
    setOpen(false);
  };

  const clearCode = () => onChange({ ...value, icdCode: "", icdLabel: "" });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Diagnosis</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* ICD-10 search */}
        <div className="space-y-1.5" ref={containerRef}>
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            ICD-10 Code Search
          </Label>

          {/* Selected tag */}
          {value.icdCode && (
            <div className="flex items-center gap-2 p-2 rounded-md bg-primary/5 border border-primary/20">
              <Badge variant="default" className="font-mono text-xs">{value.icdCode}</Badge>
              <span className="text-sm text-gray-700 flex-1">{value.icdLabel}</span>
              <button onClick={clearCode} className="text-muted-foreground hover:text-destructive transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!value.icdCode && (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by code or condition name…"
                className="pl-8 h-9"
              />
              {fetching && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                  Searching…
                </span>
              )}

              {open && results.length > 0 && (
                <ul className="absolute z-50 top-10 left-0 right-0 bg-white border rounded-lg shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                  {results.map((r) => (
                    <li key={r.code}>
                      <button
                        className="w-full text-left px-3 py-2.5 hover:bg-muted/50 transition-colors flex items-start gap-2"
                        onMouseDown={() => selectCode(r)}
                      >
                        <span className="font-mono text-xs text-primary shrink-0 mt-0.5">{r.code}</span>
                        <div className="min-w-0">
                          <p className="text-sm leading-tight">{r.label}</p>
                          <p className="text-[10px] text-muted-foreground">{r.category}</p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Clinical notes / additional diagnosis */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Clinical Notes & Diagnosis
          </Label>
          <Textarea
            value={value.notes}
            onChange={(e) => onChange({ ...value, notes: e.target.value })}
            placeholder="Describe findings, differential diagnosis, and clinical impression…"
            className="min-h-[100px]"
          />
        </div>
      </CardContent>
    </Card>
  );
}
