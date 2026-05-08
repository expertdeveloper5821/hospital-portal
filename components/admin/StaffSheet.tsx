"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { StaffDTO, DepartmentDTO, UserRoleType } from "@/types";

// ── Constants ─────────────────────────────────────────────────────────────────

const ROLES: { value: UserRoleType; label: string }[] = [
  { value: "DOCTOR",        label: "Doctor" },
  { value: "RECEPTIONIST",  label: "Receptionist" },
  { value: "NURSE",         label: "Nurse" },
  { value: "LAB_ASSISTANT", label: "Lab Assistant" },
  { value: "CHEMIST",       label: "Chemist" },
  { value: "SUPER_ADMIN",   label: "Super Admin" },
];

const WEEKDAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"] as const;

type AvailDay = { enabled: boolean; input: string };
type AvailMap = Record<string, AvailDay>;

function emptyAvail(): AvailMap {
  return Object.fromEntries(WEEKDAYS.map((d) => [d, { enabled: false, input: "" }]));
}

function availFromProfile(av: { day: string; slots: string[] }[]): AvailMap {
  const base = emptyAvail();
  for (const { day, slots } of av) {
    base[day] = { enabled: true, input: slots.join(", ") };
  }
  return base;
}

function availToPayload(av: AvailMap) {
  return WEEKDAYS.filter((d) => av[d].enabled && av[d].input.trim()).map((d) => ({
    day: d,
    slots: av[d].input.split(",").map((s) => s.trim()).filter(Boolean),
  }));
}

// ── Empty form ────────────────────────────────────────────────────────────────

function emptyForm(editingStaff?: StaffDTO | null) {
  if (!editingStaff) {
    return {
      name: "", email: "", password: "", role: "RECEPTIONIST" as UserRoleType,
      phone: "", shift: "MORNING", section: "",
      departmentId: "", specialization: "", licenseNo: "", consultationFee: "", bio: "",
    };
  }
  const dp = editingStaff.doctorProfile;
  return {
    name: editingStaff.name, email: editingStaff.email, password: "",
    role: editingStaff.role, phone: editingStaff.phone ?? "",
    shift: editingStaff.shift ?? "MORNING", section: editingStaff.section ?? "",
    departmentId:   dp?.departmentId    ?? "",
    specialization: dp?.specialization  ?? "",
    licenseNo:      dp?.licenseNo       ?? "",
    consultationFee: dp ? String(dp.consultationFee) : "",
    bio: dp?.bio ?? "",
  };
}

// ── AvailabilityScheduler sub-component ──────────────────────────────────────

function AvailabilityScheduler({ value, onChange }: { value: AvailMap; onChange: (v: AvailMap) => void }) {
  return (
    <div className="space-y-2">
      {WEEKDAYS.map((day) => (
        <div key={day} className="flex items-center gap-3">
          <input
            id={`avail-${day}`}
            type="checkbox"
            checked={value[day].enabled}
            onChange={(e) =>
              onChange({ ...value, [day]: { ...value[day], enabled: e.target.checked } })
            }
            className="h-4 w-4 rounded border-gray-300 accent-primary cursor-pointer"
          />
          <label htmlFor={`avail-${day}`} className="w-24 text-sm font-medium cursor-pointer select-none">
            {day}
          </label>
          {value[day].enabled && (
            <Input
              placeholder="09:00, 10:00, 14:30"
              value={value[day].input}
              onChange={(e) =>
                onChange({ ...value, [day]: { ...value[day], input: e.target.value } })
              }
              className="flex-1 h-8 text-xs"
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ── StaffSheet ────────────────────────────────────────────────────────────────

interface StaffSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: DepartmentDTO[];
  editingStaff?: StaffDTO | null;
  onSuccess: () => void;
}

export default function StaffSheet({
  open, onOpenChange, departments, editingStaff, onSuccess,
}: StaffSheetProps) {
  const { toast } = useToast();
  const isEdit = Boolean(editingStaff);

  const [form, setForm] = useState(() => emptyForm(editingStaff));
  const [avail, setAvail] = useState<AvailMap>(
    editingStaff?.doctorProfile ? availFromProfile(editingStaff.doctorProfile.availability) : emptyAvail()
  );
  const [saving, setSaving] = useState(false);

  // Re-initialise form when editingStaff changes (sheet reused for add vs edit)
  useEffect(() => {
    setForm(emptyForm(editingStaff));
    setAvail(
      editingStaff?.doctorProfile
        ? availFromProfile(editingStaff.doctorProfile.availability)
        : emptyAvail()
    );
  }, [editingStaff, open]);

  function set(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const isDoctor = form.role === "DOCTOR";
      const body: Record<string, unknown> = {
        name:    form.name,
        email:   form.email,
        role:    form.role,
        phone:   form.phone || undefined,
        shift:   ["RECEPTIONIST","NURSE"].includes(form.role) ? form.shift : undefined,
        section: ["LAB_ASSISTANT","CHEMIST"].includes(form.role) ? form.section : undefined,
      };

      if (!isEdit) body.password = form.password;

      if (isDoctor) {
        body.doctorProfile = {
          departmentId:    form.departmentId,
          specialization:  form.specialization,
          licenseNo:       form.licenseNo,
          consultationFee: Number(form.consultationFee) || 0,
          bio:             form.bio,
          availability:    availToPayload(avail),
        };
      }

      const url  = isEdit ? `/api/admin/staff/${editingStaff!._id}` : "/api/admin/staff";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error((await res.json()).error ?? "Request failed");

      toast({ title: isEdit ? "Staff updated" : "Staff member added" });
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-lg flex flex-col">
        <SheetHeader>
          <SheetTitle>{isEdit ? "Edit Staff Member" : "Add New Staff Member"}</SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">

            {/* ── Common fields ── */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <Label>Full Name *</Label>
                  <Input value={form.name} onChange={(e) => set("name", e.target.value)} required />
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label>Email *</Label>
                  <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required disabled={isEdit} />
                </div>
                {!isEdit && (
                  <div className="space-y-1.5 col-span-2">
                    <Label>Password *</Label>
                    <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} required={!isEdit} placeholder="Min. 8 characters" />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>Role *</Label>
                  <Select value={form.role} onValueChange={(v) => set("role", v)} disabled={isEdit}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </div>
              </div>
            </div>

            {/* ── Role-specific fields ── */}
            {form.role === "DOCTOR" && (
              <>
                <Separator />
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-gray-700">Doctor Profile</p>
                  <div className="space-y-1.5">
                    <Label>Department *</Label>
                    <Select value={form.departmentId} onValueChange={(v) => set("departmentId", v)}>
                      <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                      <SelectContent>
                        {departments.map((d) => (
                          <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Specialization *</Label>
                      <Input value={form.specialization} onChange={(e) => set("specialization", e.target.value)} required={form.role === "DOCTOR"} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>License No *</Label>
                      <Input value={form.licenseNo} onChange={(e) => set("licenseNo", e.target.value)} required={form.role === "DOCTOR"} />
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label>Consultation Fee (₹) *</Label>
                      <Input type="number" min="0" value={form.consultationFee} onChange={(e) => set("consultationFee", e.target.value)} required={form.role === "DOCTOR"} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bio</Label>
                    <Textarea rows={3} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Brief professional biography..." />
                  </div>
                  <div className="space-y-2">
                    <Label>Availability Schedule</Label>
                    <p className="text-xs text-muted-foreground">Check a day and enter time slots separated by commas (e.g. 09:00, 09:30)</p>
                    <AvailabilityScheduler value={avail} onChange={setAvail} />
                  </div>
                </div>
              </>
            )}

            {(form.role === "RECEPTIONIST" || form.role === "NURSE") && (
              <>
                <Separator />
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-gray-700">Shift Preference</p>
                  <div className="space-y-1.5">
                    <Label>Shift</Label>
                    <Select value={form.shift} onValueChange={(v) => set("shift", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MORNING">Morning (6AM – 2PM)</SelectItem>
                        <SelectItem value="EVENING">Evening (2PM – 10PM)</SelectItem>
                        <SelectItem value="NIGHT">Night (10PM – 6AM)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}

            {(form.role === "LAB_ASSISTANT" || form.role === "CHEMIST") && (
              <>
                <Separator />
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-gray-700">
                    {form.role === "LAB_ASSISTANT" ? "Lab Section" : "Pharmacy Section"}
                  </p>
                  <div className="space-y-1.5">
                    <Label>Section / Wing</Label>
                    <Input
                      placeholder={form.role === "LAB_ASSISTANT" ? "e.g. Haematology, Microbiology" : "e.g. OPD Pharmacy, IPD Pharmacy"}
                      value={form.section}
                      onChange={(e) => set("section", e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

          </div>

          {/* Footer */}
          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Add Staff"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
