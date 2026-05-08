"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, BedDouble, User } from "lucide-react";
import type { BedDTO, BedStats } from "@/types";

// ── Constants ─────────────────────────────────────────────────────────────────

const WARDS = [
  { value: "GENERAL",   label: "General",   color: "bg-blue-50   border-blue-100" },
  { value: "ICU",       label: "ICU",        color: "bg-red-50    border-red-100" },
  { value: "EMERGENCY", label: "Emergency",  color: "bg-orange-50 border-orange-100" },
  { value: "MATERNITY", label: "Maternity",  color: "bg-pink-50   border-pink-100" },
  { value: "PEDIATRIC", label: "Pediatric",  color: "bg-purple-50 border-purple-100" },
] as const;

const STATUS_CONFIG = {
  AVAILABLE:   { label: "Available",   dot: "bg-green-500", card: "bg-green-50 border-green-200 hover:border-green-400",     badge: "success"     as const },
  OCCUPIED:    { label: "Occupied",    dot: "bg-red-500",   card: "bg-red-50   border-red-200   hover:border-red-400",       badge: "destructive" as const },
  MAINTENANCE: { label: "Maintenance", dot: "bg-gray-400",  card: "bg-gray-50  border-gray-200  hover:border-gray-400",      badge: "secondary"   as const },
};

// ── Bed card ──────────────────────────────────────────────────────────────────

function BedCard({ bed, onClick }: { bed: BedDTO; onClick: () => void }) {
  const cfg = STATUS_CONFIG[bed.status];
  return (
    <button
      onClick={onClick}
      className={`relative w-full rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${cfg.card}`}
    >
      <div className="flex items-center gap-1.5 mb-2">
        <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
        <span className="text-xs text-muted-foreground">{cfg.label}</span>
      </div>
      <p className="text-xl font-bold text-gray-800 leading-none">{bed.bedNumber}</p>
      {bed.status === "OCCUPIED" && bed.patient && (
        <div className="mt-2 space-y-0.5">
          <p className="text-xs font-semibold text-gray-700 truncate">{bed.patient.name}</p>
          {bed.admittedAt && (
            <p className="text-xs text-muted-foreground">
              {new Date(bed.admittedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
            </p>
          )}
        </div>
      )}
    </button>
  );
}

// ── BedsClient ────────────────────────────────────────────────────────────────

export default function BedsClient() {
  const { toast } = useToast();

  const [beds, setBeds]     = useState<BedDTO[]>([]);
  const [stats, setStats]   = useState<BedStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeWard, setActiveWard] = useState<string>(WARDS[0].value);

  // Bed detail / action dialog
  const [dialogBed, setDialogBed]   = useState<BedDTO | null>(null);
  const [dialogMode, setDialogMode] = useState<"info" | "assign">("info");
  const [patientIdInput, setPatientIdInput] = useState("");
  const [admittedAtInput, setAdmittedAtInput] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [actionLoading, setActionLoading] = useState(false);

  // Add bed dialog
  const [addOpen, setAddOpen]       = useState(false);
  const [addWard, setAddWard]       = useState<string>(WARDS[0].value);
  const [addNumber, setAddNumber]   = useState("");
  const [addLoading, setAddLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bedsRes, statsRes] = await Promise.all([
        fetch("/api/admin/beds"),
        fetch("/api/admin/beds/stats"),
      ]);
      const [bedsData, statsData] = await Promise.all([bedsRes.json(), statsRes.json()]);
      setBeds(Array.isArray(bedsData) ? bedsData : []);
      setStats(statsData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Bed actions ──────────────────────────────────────────────────────────────

  async function patchBed(id: string, body: Record<string, unknown>) {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/beds/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: "Bed updated" });
      setDialogBed(null);
      fetchAll();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!dialogBed || !patientIdInput.trim()) return;
    await patchBed(dialogBed._id, {
      status:     "OCCUPIED",
      patientId:  patientIdInput.trim(),
      admittedAt: admittedAtInput,
    });
    setPatientIdInput("");
  }

  // ── Add bed ──────────────────────────────────────────────────────────────────

  async function handleAddBed(e: React.FormEvent) {
    e.preventDefault();
    setAddLoading(true);
    try {
      const res = await fetch("/api/admin/beds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ward: addWard, bedNumber: addNumber.trim() }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: `Bed ${addNumber} added to ${addWard} ward` });
      setAddOpen(false);
      setAddNumber("");
      fetchAll();
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setAddLoading(false);
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────

  function wardBeds(ward: string) {
    return beds.filter((b) => b.ward === ward);
  }

  function openDialog(bed: BedDTO) {
    setDialogBed(bed);
    setDialogMode("info");
    setPatientIdInput("");
    setAdmittedAtInput(new Date().toISOString().split("T")[0]);
  }

  function openAddBed(ward: string) {
    setAddWard(ward);
    setAddNumber("");
    setAddOpen(true);
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Bed Management</h2>
            <p className="text-sm text-muted-foreground">
              {stats ? `${stats.total} beds across all wards` : "Loading…"}
            </p>
          </div>
          <Button onClick={() => openAddBed(activeWard)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Bed
          </Button>
        </div>

        {/* Stats bar */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total Beds",  value: stats.total,       color: "text-gray-700",   bg: "bg-gray-50" },
              { label: "Available",   value: stats.available,   color: "text-green-700",  bg: "bg-green-50" },
              { label: "Occupied",    value: stats.occupied,    color: "text-red-700",    bg: "bg-red-50" },
              { label: "Maintenance", value: stats.maintenance, color: "text-yellow-700", bg: "bg-yellow-50" },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className={`rounded-lg px-4 py-3 ${bg}`}>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Ward tabs */}
        <Tabs value={activeWard} onValueChange={setActiveWard}>
          <TabsList className="flex h-auto flex-wrap gap-1 p-1 w-full sm:w-auto">
            {WARDS.map((w) => {
              const wardStat = stats?.byWard.find((s) => s.ward === w.value);
              return (
                <TabsTrigger key={w.value} value={w.value} className="flex items-center gap-1.5">
                  {w.label}
                  {wardStat && (
                    <span className="ml-1 rounded-full bg-white/60 px-1.5 py-0.5 text-xs font-mono">
                      {wardStat.occupied}/{wardStat.total}
                    </span>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {WARDS.map((w) => {
            const wBeds  = wardBeds(w.value);
            const wStat  = stats?.byWard.find((s) => s.ward === w.value);

            return (
              <TabsContent key={w.value} value={w.value}>
                <div className="mt-4 space-y-4">
                  {/* Ward mini-stats */}
                  {wStat && (
                    <div className="flex flex-wrap gap-3 text-sm">
                      <span className="text-muted-foreground">{wStat.total} beds total</span>
                      <span className="text-green-600 font-medium">{wStat.available} available</span>
                      <span className="text-red-600 font-medium">{wStat.occupied} occupied</span>
                      {wStat.maintenance > 0 && (
                        <span className="text-yellow-600 font-medium">{wStat.maintenance} maintenance</span>
                      )}
                    </div>
                  )}

                  {loading ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
                      ))}
                    </div>
                  ) : wBeds.length === 0 ? (
                    <div className={`flex flex-col items-center justify-center py-14 rounded-xl border-2 border-dashed ${w.color}`}>
                      <BedDouble className="w-10 h-10 mb-3 opacity-30" />
                      <p className="text-sm text-muted-foreground">No beds in {w.label} ward yet.</p>
                      <Button variant="outline" size="sm" className="mt-3" onClick={() => openAddBed(w.value)}>
                        <Plus className="w-4 h-4 mr-1.5" />
                        Add first bed
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                        {wBeds.map((bed) => (
                          <BedCard key={bed._id} bed={bed} onClick={() => openDialog(bed)} />
                        ))}
                        {/* Add bed tile */}
                        <button
                          onClick={() => openAddBed(w.value)}
                          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 p-3 text-muted-foreground hover:border-primary hover:text-primary transition-colors min-h-[80px]"
                        >
                          <Plus className="w-5 h-5 mb-1" />
                          <span className="text-xs">Add bed</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>

      {/* ── Bed action dialog ── */}
      <Dialog
        open={Boolean(dialogBed)}
        onOpenChange={(o) => { if (!o) { setDialogBed(null); setDialogMode("info"); } }}
      >
        {dialogBed && (
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-muted-foreground" />
                Bed {dialogBed.bedNumber}
                <span className="text-xs text-muted-foreground font-normal ml-1">
                  · {WARDS.find((w) => w.value === dialogBed.ward)?.label ?? dialogBed.ward}
                </span>
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-1">
              <Badge variant={STATUS_CONFIG[dialogBed.status].badge}>
                {STATUS_CONFIG[dialogBed.status].label}
              </Badge>

              {dialogBed.status === "OCCUPIED" && dialogBed.patient && (
                <div className="rounded-lg bg-red-50 p-3 space-y-1">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{dialogBed.patient.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{dialogBed.patient.email}</p>
                  {dialogBed.admittedAt && (
                    <p className="text-xs text-muted-foreground">
                      Admitted: {new Date(dialogBed.admittedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}
                    </p>
                  )}
                </div>
              )}

              {/* Assign patient form */}
              {dialogMode === "assign" && (
                <form onSubmit={handleAssign} className="space-y-3 border rounded-lg p-3 bg-gray-50">
                  <p className="text-sm font-semibold">Assign Patient</p>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Patient User ID *</Label>
                    <Input
                      value={patientIdInput}
                      onChange={(e) => setPatientIdInput(e.target.value)}
                      placeholder="MongoDB ObjectId"
                      required
                      className="h-8 text-xs font-mono"
                    />
                    <p className="text-xs text-muted-foreground">Find IDs at <Link href="/admin/staff" className="underline">Staff → Patients</Link></p>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Admission Date</Label>
                    <Input
                      type="date"
                      value={admittedAtInput}
                      onChange={(e) => setAdmittedAtInput(e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setDialogMode("info")}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={actionLoading}>
                      {actionLoading ? "Saving…" : "Confirm"}
                    </Button>
                  </div>
                </form>
              )}

              {/* Action buttons */}
              {dialogMode === "info" && (
                <div className="flex flex-col gap-2">
                  {dialogBed.status === "OCCUPIED" && (
                    <>
                      {dialogBed.patient && (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/staff/${dialogBed.patient._id}`}>
                            <User className="w-4 h-4 mr-2" />
                            View Patient
                          </Link>
                        </Button>
                      )}
                      <Button
                        variant="outline" size="sm"
                        onClick={() => patchBed(dialogBed._id, { status: "AVAILABLE" })}
                        disabled={actionLoading}
                      >
                        Mark Available
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        onClick={() => patchBed(dialogBed._id, { status: "MAINTENANCE" })}
                        disabled={actionLoading}
                      >
                        Mark Maintenance
                      </Button>
                    </>
                  )}

                  {dialogBed.status === "AVAILABLE" && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => setDialogMode("assign")}
                      >
                        Assign Patient
                      </Button>
                      <Button
                        variant="outline" size="sm"
                        onClick={() => patchBed(dialogBed._id, { status: "MAINTENANCE" })}
                        disabled={actionLoading}
                      >
                        Mark Maintenance
                      </Button>
                    </>
                  )}

                  {dialogBed.status === "MAINTENANCE" && (
                    <Button
                      size="sm"
                      onClick={() => patchBed(dialogBed._id, { status: "AVAILABLE" })}
                      disabled={actionLoading}
                    >
                      Mark Available
                    </Button>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* ── Add bed dialog ── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Bed</DialogTitle></DialogHeader>
          <form onSubmit={handleAddBed} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Ward</Label>
              <select
                value={addWard}
                onChange={(e) => setAddWard(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
              >
                {WARDS.map((w) => (
                  <option key={w.value} value={w.value}>{w.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Bed Number *</Label>
              <Input
                value={addNumber}
                onChange={(e) => setAddNumber(e.target.value)}
                placeholder="e.g. G-01, ICU-3"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={addLoading}>{addLoading ? "Adding…" : "Add Bed"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
