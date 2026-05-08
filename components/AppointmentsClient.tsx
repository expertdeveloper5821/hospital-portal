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
import { formatDate, formatTime } from "@/lib/utils";
import { Plus } from "lucide-react";
import type { AppointmentDTO, PaginatedResponse } from "@/types";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "success" | "warning" | "info"> = {
  PENDING:    "warning",
  CONFIRMED:  "success",
  COMPLETED:  "secondary",
  CANCELLED:  "destructive",
  NO_SHOW:    "destructive",
};

const emptyForm = {
  patientId: "", doctorId: "", departmentId: "", date: "", timeSlot: "",
  type: "SCHEDULED", reason: "",
};

export default function AppointmentsClient() {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<AppointmentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams();
    if (filterStatus) query.set("status", filterStatus);
    if (filterDate) query.set("date", filterDate);
    try {
      const res = await fetch(`/api/appointments?${query}`);
      const data: PaginatedResponse<AppointmentDTO> = await res.json();
      setAppointments(data.data);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterDate]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  function update(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: "Appointment scheduled" });
      setOpen(false);
      setForm(emptyForm);
      fetchAppointments();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast({ title: "Status updated" });
      fetchAppointments();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Appointments</h2>
          <p className="text-muted-foreground text-sm">{total} total appointments</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Schedule Appointment</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Schedule New Appointment</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Patient User ID *</Label>
                <Input placeholder="MongoDB ObjectId" value={form.patientId} onChange={(e) => update("patientId", e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Doctor User ID *</Label>
                <Input placeholder="MongoDB ObjectId" value={form.doctorId} onChange={(e) => update("doctorId", e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Department ID *</Label>
                <Input placeholder="MongoDB ObjectId" value={form.departmentId} onChange={(e) => update("departmentId", e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input type="date" value={form.date} onChange={(e) => update("date", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Time Slot *</Label>
                  <Input placeholder="09:00" value={form.timeSlot} onChange={(e) => update("timeSlot", e.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select value={form.type} onValueChange={(v) => update("type", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SCHEDULED">Scheduled</SelectItem>
                    <SelectItem value="WALK_IN">Walk-in</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Reason / Notes</Label>
                <Input value={form.reason} onChange={(e) => update("reason", e.target.value)} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Schedule"}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3 flex-wrap">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Statuses</SelectItem>
            {["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          className="w-44"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
              </TableRow>
            ) : appointments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No appointments found</TableCell>
              </TableRow>
            ) : (
              appointments.map((a) => (
                <TableRow key={a._id}>
                  <TableCell className="font-medium">{a.patient?.name ?? "—"}</TableCell>
                  <TableCell>{a.doctor?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{a.department?.name ?? "—"}</TableCell>
                  <TableCell className="text-sm">
                    <div>{formatDate(a.date)}</div>
                    <div className="text-muted-foreground">{a.timeSlot}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="info" className="text-xs">{a.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[a.status] ?? "default"} className="text-xs">
                      {a.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select onValueChange={(v) => updateStatus(a._id, v)}>
                      <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="Update" /></SelectTrigger>
                      <SelectContent>
                        {["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => (
                          <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
