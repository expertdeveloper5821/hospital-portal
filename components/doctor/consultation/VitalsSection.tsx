"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface VitalsForm {
  bpSystolic:  string;
  bpDiastolic: string;
  temperature: string;
  pulse:       string;
  spo2:        string;
  weight:      string;
  height:      string;
}

interface Props {
  vitals:    VitalsForm;
  onChange:  (v: VitalsForm) => void;
}

function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: "Underweight", color: "text-blue-600"   };
  if (bmi < 25)   return { label: "Normal",      color: "text-green-600"  };
  if (bmi < 30)   return { label: "Overweight",  color: "text-amber-600"  };
  return              { label: "Obese",       color: "text-destructive" };
}

function Field({
  label, unit, value, onChange, placeholder, min, max,
}: {
  label:       string;
  unit?:       string;
  value:       string;
  onChange:    (v: string) => void;
  placeholder?: string;
  min?:        number;
  max?:        number;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {label}{unit && <span className="ml-1 normal-case">({unit})</span>}
      </Label>
      <Input
        type="number"
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        className="h-9"
      />
    </div>
  );
}

export default function VitalsSection({ vitals, onChange }: Props) {
  const set = (key: keyof VitalsForm) => (val: string) =>
    onChange({ ...vitals, [key]: val });

  const w   = parseFloat(vitals.weight);
  const h   = parseFloat(vitals.height);
  const bmi = w > 0 && h > 0 ? w / Math.pow(h / 100, 2) : null;
  const cat = bmi ? bmiCategory(bmi) : null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Vitals</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Blood pressure — two fields side by side */}
          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Blood Pressure (mmHg)
            </Label>
            <div className="flex items-center gap-1">
              <Input
                type="number" inputMode="numeric"
                value={vitals.bpSystolic}
                placeholder="120"
                onChange={(e) => set("bpSystolic")(e.target.value)}
                className="h-9"
              />
              <span className="text-muted-foreground font-bold">/</span>
              <Input
                type="number" inputMode="numeric"
                value={vitals.bpDiastolic}
                placeholder="80"
                onChange={(e) => set("bpDiastolic")(e.target.value)}
                className="h-9"
              />
            </div>
          </div>

          <Field label="Temperature" unit="°C" value={vitals.temperature} onChange={set("temperature")} placeholder="37.0" min={30} max={45} />
          <Field label="Pulse"       unit="bpm" value={vitals.pulse}       onChange={set("pulse")}       placeholder="72"   min={20} max={300} />
          <Field label="SpO₂"        unit="%"   value={vitals.spo2}        onChange={set("spo2")}        placeholder="98"   min={50} max={100} />
          <Field label="Weight"      unit="kg"  value={vitals.weight}      onChange={set("weight")}      placeholder="70"   min={1}  max={300} />
          <Field label="Height"      unit="cm"  value={vitals.height}      onChange={set("height")}      placeholder="170"  min={50} max={250} />

          {/* BMI display */}
          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              BMI (auto)
            </Label>
            <div className="h-9 flex items-center px-3 rounded-md border bg-muted/40">
              {bmi ? (
                <span className={cn("text-sm font-semibold", cat?.color)}>
                  {bmi.toFixed(1)} — {cat?.label}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">Enter weight & height</span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
