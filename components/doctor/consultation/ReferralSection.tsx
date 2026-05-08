"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

export interface ReferralForm {
  departmentId: string;
  doctorId:     string;
  notes:        string;
}

interface Department { _id: string; name: string; }
interface ReferralDoctor { _id: string; userId: string; name: string; specialization: string; }

interface Props {
  value:            ReferralForm;
  onChange:         (v: ReferralForm) => void;
  departments:      Department[];
  myDepartmentId:   string | null;
}

export default function ReferralSection({ value, onChange, departments, myDepartmentId }: Props) {
  const [enabled,  setEnabled]  = useState(false);
  const [doctors,  setDoctors]  = useState<ReferralDoctor[]>([]);
  const [loading,  setLoading]  = useState(false);

  const otherDepts = departments.filter((d) => d._id !== myDepartmentId);

  useEffect(() => {
    if (!value.departmentId) { setDoctors([]); return; }
    setLoading(true);
    fetch(`/api/doctor/referral/doctors?departmentId=${value.departmentId}`)
      .then((r) => r.ok ? r.json() : [])
      .then((data) => { setDoctors(data); setLoading(false); })
      .catch(() => { setDoctors([]); setLoading(false); });
  }, [value.departmentId]);

  const setDept = (id: string) => onChange({ ...value, departmentId: id, doctorId: "" });
  const setDoc  = (id: string) => onChange({ ...value, doctorId: id });
  const setNote = (n: string)  => onChange({ ...value, notes: n });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Referral <span className="text-xs font-normal text-muted-foreground ml-1">(optional)</span></CardTitle>
          <Switch
            checked={enabled}
            onCheckedChange={(v) => {
              setEnabled(v);
              if (!v) onChange({ departmentId: "", doctorId: "", notes: "" });
            }}
          />
        </div>
      </CardHeader>

      {enabled && (
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Refer to Department
              </Label>
              <Select value={value.departmentId} onValueChange={setDept}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department…" />
                </SelectTrigger>
                <SelectContent>
                  {otherDepts.map((d) => (
                    <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Refer to Doctor <span className="normal-case font-normal">(optional)</span>
              </Label>
              <Select
                value={value.doctorId}
                onValueChange={setDoc}
                disabled={!value.departmentId || loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={loading ? "Loading…" : "Any available doctor"} />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d._id} value={d.userId}>
                      {d.name} — {d.specialization}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Referral Notes
            </Label>
            <Textarea
              value={value.notes}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason for referral, relevant findings, and specific requests…"
              className="min-h-[80px]"
            />
          </div>
        </CardContent>
      )}
    </Card>
  );
}
