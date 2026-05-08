"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Stethoscope, CalendarDays, Users, ExternalLink } from "lucide-react";
import type { DepartmentFullDTO } from "@/types";

interface DoctorOption { _id: string; name: string }

const emptyForm = { name: "", description: "", headDoctorId: "" };

export default function DepartmentsClient() {
  const { toast } = useToast();
  const [departments, setDepartments] = useState<DepartmentFullDTO[]>([]);
  const [loading, setLoading]         = useState(true);
  const [modalOpen, setModalOpen]     = useState(false);
  const [editing, setEditing]         = useState<DepartmentFullDTO | null>(null);
  const [form, setForm]               = useState(emptyForm);
  const [saving, setSaving]           = useState(false);
  const [doctors, setDoctors]         = useState<DoctorOption[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<DepartmentFullDTO | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const fetchDepts = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch("/api/admin/departments");
      const data = await res.json();
      setDepartments(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDepts(); }, [fetchDepts]);

  async function openModal(dept?: DepartmentFullDTO) {
    setEditing(dept ?? null);
    setForm(
      dept
        ? { name: dept.name, description: dept.description ?? "", headDoctorId: dept.headDoctorId ?? "" }
        : emptyForm
    );
    setModalOpen(true);

    // Lazy-load doctor options
    if (doctors.length === 0) {
      const res  = await fetch("/api/admin/staff?role=DOCTOR&limit=100");
      const data = await res.json();
      setDoctors((data.data ?? []).map((s: any) => ({ _id: s._id, name: s.name })));
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        name:         form.name.trim(),
        description:  form.description.trim() || undefined,
        headDoctorId: form.headDoctorId || undefined,
      };
      const url    = editing ? `/api/admin/departments/${editing._id}` : "/api/admin/departments";
      const method = editing ? "PATCH" : "POST";
      const res    = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: editing ? "Department updated" : "Department created" });
      setModalOpen(false);
      fetchDepts();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/departments/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: `"${deleteTarget.name}" deleted` });
      setDeleteTarget(null);
      fetchDepts();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
            <p className="text-sm text-muted-foreground">{departments.length} departments</p>
          </div>
          <Button onClick={() => openModal()}>
            <Plus className="w-4 h-4 mr-2" />
            Add Department
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6 h-44 bg-gray-50" />
              </Card>
            ))}
          </div>
        ) : departments.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Stethoscope className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No departments yet. Add your first department.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <Card key={dept._id} className="hover:shadow-md transition-shadow group">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                      <Stethoscope className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8"
                        onClick={() => openModal(dept)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(dept)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <Link href={`/admin/departments/${dept._id}`} className="block group/link">
                    <h3 className="font-semibold text-gray-900 group-hover/link:text-primary flex items-center gap-1.5">
                      {dept.name}
                      <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                    </h3>
                  </Link>

                  {dept.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{dept.description}</p>
                  )}

                  {dept.headDoctor && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Head: <span className="font-medium text-gray-700">{dept.headDoctor.name}</span>
                    </p>
                  )}

                  <div className="flex items-center gap-4 mt-4 pt-3 border-t">
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Users className="w-3.5 h-3.5" />
                      <span>{dept.doctorCount} doctor{dept.doctorCount !== 1 ? "s" : ""}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>{dept.appointmentCount} appointments</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Department" : "Add Department"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
                placeholder="e.g. Cardiology"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Brief description of this department…"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Head Doctor</Label>
              <Select
                value={form.headDoctorId || "NONE"}
                onValueChange={(v) => setForm((f) => ({ ...f, headDoctorId: v === "NONE" ? "" : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a doctor (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">No head doctor</SelectItem>
                  {doctors.map((d) => (
                    <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Department</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground mt-2">
            Delete <span className="font-semibold text-gray-900">{deleteTarget?.name}</span>?
            This will fail if any doctors are still assigned to it.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
