"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Stethoscope } from "lucide-react";
import type { DoctorDTO, PaginatedResponse } from "@/types";

const emptyForm = {
  userId: "", departmentId: "", specialization: "", licenseNo: "", consultationFee: "", bio: "",
};

export default function DoctorsClient() {
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<DoctorDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/doctors");
      const data: PaginatedResponse<DoctorDTO> = await res.json();
      setDoctors(data.data);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDoctors(); }, [fetchDoctors]);

  function update(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, consultationFee: Number(form.consultationFee) }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: "Doctor added successfully" });
      setOpen(false);
      setForm(emptyForm);
      fetchDoctors();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Doctors</h2>
          <p className="text-muted-foreground text-sm">{total} total doctors</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Add Doctor</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Add New Doctor</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>User ID (MongoDB ObjectId) *</Label>
                <Input value={form.userId} onChange={(e) => update("userId", e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Department ID (MongoDB ObjectId) *</Label>
                <Input value={form.departmentId} onChange={(e) => update("departmentId", e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Specialization *</Label>
                  <Input value={form.specialization} onChange={(e) => update("specialization", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>License No *</Label>
                  <Input value={form.licenseNo} onChange={(e) => update("licenseNo", e.target.value)} required />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Consultation Fee (₹) *</Label>
                  <Input type="number" min="0" value={form.consultationFee} onChange={(e) => update("consultationFee", e.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Bio</Label>
                <Input value={form.bio} onChange={(e) => update("bio", e.target.value)} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Doctor"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse"><CardContent className="p-6 h-40 bg-gray-50" /></Card>
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Stethoscope className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p>No doctors found. Add your first doctor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((d) => (
            <Card key={d._id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <Stethoscope className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">{d.user?.name ?? "—"}</p>
                    <p className="text-sm text-muted-foreground">{d.specialization}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{d.department?.name ?? "—"}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs font-medium text-gray-700">₹{d.consultationFee}</span>
                      <span className="text-xs text-muted-foreground">· {d.licenseNo}</span>
                    </div>
                    {d.bio && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{d.bio}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
