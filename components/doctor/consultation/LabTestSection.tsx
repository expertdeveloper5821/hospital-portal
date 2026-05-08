"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface LabTestForm {
  testName: string;
  priority: "NORMAL" | "URGENT";
  notes:    string;
  checked:  boolean;
}

interface Props {
  labTests: LabTestForm[];
  onChange: (tests: LabTestForm[]) => void;
}

const COMMON_TESTS = [
  "CBC (Complete Blood Count)",
  "LFT (Liver Function Tests)",
  "RFT (Renal Function Tests)",
  "Lipid Profile",
  "Blood Sugar — Fasting",
  "Blood Sugar — Random",
  "HbA1c",
  "Urine R/M",
  "Thyroid Profile (TSH)",
  "ECG",
  "X-Ray Chest (PA)",
  "USG Abdomen",
  "Echocardiography",
  "Stool Examination",
  "Blood Culture & Sensitivity",
  "Urine Culture & Sensitivity",
  "VDRL",
  "HIV I & II",
  "HBsAg",
  "PT / INR",
];

export function initLabTests(): LabTestForm[] {
  return COMMON_TESTS.map((name) => ({
    testName: name,
    priority: "NORMAL",
    notes:    "",
    checked:  false,
  }));
}

export default function LabTestSection({ labTests, onChange }: Props) {
  const toggle = (i: number) =>
    onChange(labTests.map((t, idx) => (idx === i ? { ...t, checked: !t.checked } : t)));

  const setPriority = (i: number, p: "NORMAL" | "URGENT") =>
    onChange(labTests.map((t, idx) => (idx === i ? { ...t, priority: p } : t)));

  const setNotes = (i: number, notes: string) =>
    onChange(labTests.map((t, idx) => (idx === i ? { ...t, notes } : t)));

  const selectedCount = labTests.filter((t) => t.checked).length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Lab Test Requests</CardTitle>
          {selectedCount > 0 && (
            <span className="text-xs bg-primary/10 text-primary rounded-full px-2.5 py-0.5 font-medium">
              {selectedCount} selected
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {labTests.map((test, i) => (
            <div
              key={test.testName}
              className={cn(
                "rounded-lg border transition-colors",
                test.checked ? "border-primary/30 bg-primary/5" : "border-border bg-white"
              )}
            >
              {/* Checkbox row */}
              <label className="flex items-center gap-3 px-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={test.checked}
                  onChange={() => toggle(i)}
                  className="w-4 h-4 rounded accent-primary"
                />
                <span className="text-sm font-medium flex-1">{test.testName}</span>
                {test.checked && (
                  <div className="flex rounded-full border overflow-hidden text-[10px] font-semibold shrink-0">
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setPriority(i, "NORMAL"); }}
                      className={cn(
                        "px-2 py-0.5 transition-colors",
                        test.priority === "NORMAL"
                          ? "bg-green-500 text-white"
                          : "bg-white text-muted-foreground hover:bg-gray-50"
                      )}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setPriority(i, "URGENT"); }}
                      className={cn(
                        "px-2 py-0.5 transition-colors",
                        test.priority === "URGENT"
                          ? "bg-destructive text-white"
                          : "bg-white text-muted-foreground hover:bg-gray-50"
                      )}
                    >
                      Urgent
                    </button>
                  </div>
                )}
              </label>

              {/* Notes field — visible when checked */}
              {test.checked && (
                <div className="px-3 pb-2.5">
                  <Textarea
                    value={test.notes}
                    onChange={(e) => setNotes(i, e.target.value)}
                    placeholder="Clinical notes for this test (optional)…"
                    className="min-h-[52px] text-xs"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
