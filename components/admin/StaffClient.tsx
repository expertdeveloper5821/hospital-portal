"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import StaffSheet from "@/components/admin/StaffSheet";
import { Plus, Search, Eye, Pencil, Trash2 } from "lucide-react";
import type { StaffDTO, DepartmentDTO, PaginatedResponse } from "@/types";

// ── Role styling ───────────────────────────────────────────────────────────────

const ROLE_STYLE: Record<string, string> = {
  SUPER_ADMIN:   "bg-violet-100 text-violet-700",
  DOCTOR:        "bg-blue-100 text-blue-700",
  RECEPTIONIST:  "bg-green-100 text-green-700",
  LAB_ASSISTANT: "bg-yellow-100 text-yellow-700",
  CHEMIST:       "bg-orange-100 text-orange-700",
  NURSE:         "bg-pink-100 text-pink-700",
  PATIENT:       "bg-gray-100 text-gray-700",
};

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN:   "Super Admin",
  DOCTOR:        "Doctor",
  RECEPTIONIST:  "Receptionist",
  LAB_ASSISTANT: "Lab Assistant",
  CHEMIST:       "Chemist",
  NURSE:         "Nurse",
  PATIENT:       "Patient",
};

function Initials({ name }: { name: string }) {
  const letters = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-semibold text-primary">
      {letters}
    </div>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  departments: DepartmentDTO[];
}

export default function StaffClient({ departments }: Props) {
  const { toast } = useToast();

  const [staff, setStaff]           = useState<StaffDTO[]>([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading]       = useState(true);

  const [filterRole, setFilterRole]   = useState("");
  const [filterDept, setFilterDept]   = useState("");
  const [search, setSearch]           = useState("");
  const [searchInput, setSearchInput] = useState("");

  const [sheetOpen, setSheetOpen]       = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffDTO | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<StaffDTO | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const fetchStaff = useCallback(async (p = 1) => {
    setLoading(true);
    const q = new URLSearchParams({ page: String(p), limit: "20" });
    if (filterRole) q.set("role", filterRole);
    if (filterDept) q.set("department", filterDept);
    if (search)     q.set("search", search);
    try {
      const res = await fetch(`/api/admin/staff?${q}`);
      const data: PaginatedResponse<StaffDTO> = await res.json();
      setStaff(data.data);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setPage(data.page);
    } finally {
      setLoading(false);
    }
  }, [filterRole, filterDept, search]);

  useEffect(() => { fetchStaff(1); }, [fetchStaff]);

  function openAdd() {
    setEditingStaff(null);
    setSheetOpen(true);
  }

  function openEdit(s: StaffDTO) {
    setEditingStaff(s);
    setSheetOpen(true);
  }

  async function handleToggle(s: StaffDTO) {
    const prev = s.isActive;
    // Optimistic update
    setStaff((list) => list.map((x) => x._id === s._id ? { ...x, isActive: !prev } : x));
    const res = await fetch(`/api/admin/staff/${s._id}/toggle`, { method: "PATCH" });
    if (!res.ok) {
      setStaff((list) => list.map((x) => x._id === s._id ? { ...x, isActive: prev } : x));
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/staff/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      toast({ title: `${deleteTarget.name} deactivated` });
      setDeleteTarget(null);
      fetchStaff(page);
    } catch (err) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearch(searchInput);
  }

  const deptOptions = departments.filter((d) => d.name);

  return (
    <>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Staff Management</h2>
            <p className="text-sm text-muted-foreground">{total} total staff members</p>
          </div>
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Add Staff
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <Select value={filterRole} onValueChange={(v) => setFilterRole(v === "ALL" ? "" : v)}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              {Object.entries(ROLE_LABELS).map(([v, l]) => (
                <SelectItem key={v} value={v}>{l}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterDept} onValueChange={(v) => setFilterDept(v === "ALL" ? "" : v)}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Departments</SelectItem>
              {deptOptions.map((d) => (
                <SelectItem key={d._id} value={d._id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-[200px] max-w-xs">
            <Input
              placeholder="Search name or email…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="outline" size="icon">
              <Search className="w-4 h-4" />
            </Button>
          </form>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Dept / Shift</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : staff.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                    No staff members found
                  </TableCell>
                </TableRow>
              ) : (
                staff.map((s) => (
                  <TableRow key={s._id} className={!s.isActive ? "opacity-50" : undefined}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Initials name={s.name} />
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{s.name}</p>
                          <p className="text-xs text-muted-foreground hidden sm:block">{s.phone ?? "—"}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_STYLE[s.role] ?? "bg-gray-100 text-gray-700"}`}>
                        {ROLE_LABELS[s.role] ?? s.role}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {s.doctorProfile?.department?.name
                        ?? (s.shift ? `${s.shift.charAt(0) + s.shift.slice(1).toLowerCase()} shift` : null)
                        ?? s.section
                        ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.email}</TableCell>
                    <TableCell>
                      <Switch
                        checked={s.isActive}
                        onCheckedChange={() => handleToggle(s)}
                        aria-label={`Toggle ${s.name}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                          <Link href={`/admin/staff/${s._id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEdit(s)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(s)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={page === p ? "default" : "outline"}
                onClick={() => fetchStaff(p)}
              >
                {p}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Sheet */}
      <StaffSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        departments={departments}
        editingStaff={editingStaff}
        onSuccess={() => fetchStaff(page)}
      />

      {/* Delete confirm dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Deactivate Staff Member</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground mt-2">
            This will set <span className="font-semibold text-gray-900">{deleteTarget?.name}</span> to inactive.
            They will no longer be able to log in. This action can be reversed via the status toggle.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deactivating…" : "Deactivate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
