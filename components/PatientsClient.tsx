"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate, calculateAge } from "@/lib/utils";
import { Plus, Search } from "lucide-react";
import type { PatientDTO, PaginatedResponse } from "@/types";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const emptyForm = {
  userId: "",
  dob: "",
  gender: "MALE",
  bloodGroup: "O+",
  address: { street: "", city: "", state: "", pincode: "" },
  emergencyContact: { name: "", phone: "", relation: "" },
};

export default function PatientsClient() {
  const { toast } = useToast();
  const [patients, setPatients] = useState<PatientDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchPatients = useCallback(async (p = 1, q = "") => {
    setLoading(true);
    const query = new URLSearchParams({ page: String(p), limit: "10" });
    if (q) query.set("search", q);
    try {
      const res = await fetch(`/api/patients?${query}`);
      const data: PaginatedResponse<PatientDTO> = await res.json();
      setPatients(data.data);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setPage(data.page);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPatients(); }, [fetchPatients]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchPatients(1, search);
  }

  function updateForm(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateNested(section: "address" | "emergencyContact", key: string, value: string) {
    setForm((prev) => ({ ...prev, [section]: { ...prev[section], [key]: value } }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: "Patient registered successfully" });
      setOpen(false);
      setForm(emptyForm);
      fetchPatients();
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
          <h2 className="text-2xl font-bold text-gray-900">Patients</h2>
          <p className="text-muted-foreground text-sm">{total} total patients</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Add Patient</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Register New Patient</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>User ID (MongoDB ObjectId) *</Label>
                <Input value={form.userId} onChange={(e) => updateForm("userId", e.target.value)} required />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date of Birth *</Label>
                  <Input type="date" value={form.dob} onChange={(e) => updateForm("dob", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Gender *</Label>
                  <Select value={form.gender} onValueChange={(v) => updateForm("gender", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MALE">Male</SelectItem>
                      <SelectItem value="FEMALE">Female</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Blood Group *</Label>
                  <Select value={form.bloodGroup} onValueChange={(v) => updateForm("bloodGroup", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <p className="text-sm font-semibold text-gray-700">Address</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label>Street *</Label>
                  <Input value={form.address.street} onChange={(e) => updateNested("address", "street", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>City *</Label>
                  <Input value={form.address.city} onChange={(e) => updateNested("address", "city", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>State *</Label>
                  <Input value={form.address.state} onChange={(e) => updateNested("address", "state", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Pincode *</Label>
                  <Input value={form.address.pincode} onChange={(e) => updateNested("address", "pincode", e.target.value)} required />
                </div>
              </div>

              <p className="text-sm font-semibold text-gray-700">Emergency Contact</p>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input value={form.emergencyContact.name} onChange={(e) => updateNested("emergencyContact", "name", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <Input value={form.emergencyContact.phone} onChange={(e) => updateNested("emergencyContact", "phone", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Relation *</Label>
                  <Input value={form.emergencyContact.relation} onChange={(e) => updateNested("emergencyContact", "relation", e.target.value)} required />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Register Patient"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <Input placeholder="Search patients..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button type="submit" variant="outline" size="icon">
          <Search className="w-4 h-4" />
        </Button>
      </form>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Age / Gender</TableHead>
              <TableHead>Blood Group</TableHead>
              <TableHead>City</TableHead>
              <TableHead>Registered</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading patients...</TableCell>
              </TableRow>
            ) : patients.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No patients found</TableCell>
              </TableRow>
            ) : (
              patients.map((p) => (
                <TableRow key={p._id}>
                  <TableCell className="font-medium">{p.user?.name ?? "—"}</TableCell>
                  <TableCell>{calculateAge(p.dob)} / <span className="capitalize">{p.gender.toLowerCase()}</span></TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">{p.bloodGroup}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.address.city}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{formatDate(p.createdAt)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Button key={p} size="sm" variant={page === p ? "default" : "outline"} onClick={() => fetchPatients(p, search)}>
              {p}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
