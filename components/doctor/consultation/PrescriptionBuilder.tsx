"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";

export interface MedicineRow {
  id:           string;
  name:         string;
  dosage:       string;
  frequency:    string;
  duration:     string;
  instructions: string;
}

interface Props {
  medicines:           MedicineRow[];
  specialInstructions: string;
  onMedicinesChange:   (rows: MedicineRow[]) => void;
  onSIChange:          (v: string) => void;
}

const FREQUENCIES = [
  { value: "OD",  label: "OD — Once daily" },
  { value: "BD",  label: "BD — Twice daily" },
  { value: "TDS", label: "TDS — Thrice daily" },
  { value: "QID", label: "QID — Four times daily" },
  { value: "SOS", label: "SOS — As needed" },
  { value: "HS",  label: "HS — At bedtime" },
  { value: "AC",  label: "AC — Before meals" },
  { value: "PC",  label: "PC — After meals" },
];

function MedicineTypeahead({
  value,
  onChange,
}: {
  value: string;
  onChange: (name: string) => void;
}) {
  const [query,   setQuery]   = useState(value);
  const [results, setResults] = useState<{ _id: string; name: string; genericName: string | null }[]>([]);
  const [open,    setOpen]    = useState(false);
  const timer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef  = useRef<HTMLDivElement>(null);

  useEffect(() => { setQuery(value); }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const search = (q: string) => {
    setQuery(q);
    onChange(q);
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) { setResults([]); setOpen(false); return; }
    timer.current = setTimeout(async () => {
      const r = await fetch(`/api/doctor/medicines?q=${encodeURIComponent(q)}`);
      if (r.ok) { setResults(await r.json()); setOpen(true); }
    }, 200);
  };

  const pick = (name: string) => {
    setQuery(name);
    onChange(name);
    setResults([]);
    setOpen(false);
  };

  return (
    <div className="relative" ref={boxRef}>
      <Input
        value={query}
        onChange={(e) => search(e.target.value)}
        placeholder="Medicine name"
        className="h-8 text-sm"
      />
      {open && results.length > 0 && (
        <ul className="absolute z-50 top-9 left-0 right-0 bg-white border rounded-md shadow-lg overflow-y-auto max-h-44">
          {results.map((m) => (
            <li key={m._id}>
              <button
                className="w-full text-left px-3 py-2 hover:bg-muted/50 transition-colors text-sm"
                onMouseDown={() => pick(m.name)}
              >
                <span className="font-medium">{m.name}</span>
                {m.genericName && (
                  <span className="text-muted-foreground text-xs ml-1">({m.genericName})</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function newRow(): MedicineRow {
  return { id: crypto.randomUUID(), name: "", dosage: "", frequency: "OD", duration: "", instructions: "" };
}

export default function PrescriptionBuilder({
  medicines,
  specialInstructions,
  onMedicinesChange,
  onSIChange,
}: Props) {
  const update = (id: string, field: keyof MedicineRow, val: string) =>
    onMedicinesChange(medicines.map((r) => (r.id === id ? { ...r, [field]: val } : r)));

  const remove = (id: string) => onMedicinesChange(medicines.filter((r) => r.id !== id));

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Prescription</CardTitle>
          <Button
            type="button" variant="outline" size="sm" className="h-7 text-xs gap-1"
            onClick={() => onMedicinesChange([...medicines, newRow()])}
          >
            <Plus className="w-3 h-3" /> Add Medicine
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {medicines.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4 border rounded-lg border-dashed">
            No medicines added. Click "Add Medicine" to begin.
          </p>
        ) : (
          <div className="space-y-2">
            {/* Header row */}
            <div className="hidden sm:grid grid-cols-[2fr_1fr_1.2fr_1fr_1.5fr_auto] gap-2 px-1">
              {["Medicine", "Dosage", "Frequency", "Duration", "Instructions", ""].map((h) => (
                <span key={h} className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{h}</span>
              ))}
            </div>

            {medicines.map((row) => (
              <div key={row.id} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1.2fr_1fr_1.5fr_auto] gap-2 items-start p-2 rounded-lg border bg-gray-50/60">
                <MedicineTypeahead value={row.name} onChange={(v) => update(row.id, "name", v)} />

                <Input
                  value={row.dosage}
                  onChange={(e) => update(row.id, "dosage", e.target.value)}
                  placeholder="e.g. 500mg"
                  className="h-8 text-sm"
                />

                <Select value={row.frequency} onValueChange={(v) => update(row.id, "frequency", v)}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCIES.map((f) => (
                      <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  value={row.duration}
                  onChange={(e) => update(row.id, "duration", e.target.value)}
                  placeholder="e.g. 5 days"
                  className="h-8 text-sm"
                />

                <Input
                  value={row.instructions}
                  onChange={(e) => update(row.id, "instructions", e.target.value)}
                  placeholder="After food, etc."
                  className="h-8 text-sm"
                />

                <Button
                  type="button" variant="ghost" size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-red-50 shrink-0"
                  onClick={() => remove(row.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Special instructions */}
        <div className="space-y-1.5 pt-2">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Special Instructions
          </Label>
          <Textarea
            value={specialInstructions}
            onChange={(e) => onSIChange(e.target.value)}
            placeholder="Dietary advice, lifestyle modifications, follow-up instructions…"
            className="min-h-[72px]"
          />
        </div>
      </CardContent>
    </Card>
  );
}
