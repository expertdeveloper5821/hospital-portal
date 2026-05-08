"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import StaffSheet from "@/components/admin/StaffSheet";
import { ArrowLeft, Pencil, Mail, Phone, Clock, ShieldCheck } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { StaffDTO, DepartmentDTO } from "@/types";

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
  SUPER_ADMIN: "Super Admin", DOCTOR: "Doctor", RECEPTIONIST: "Receptionist",
  LAB_ASSISTANT: "Lab Assistant", CHEMIST: "Chemist", NURSE: "Nurse", PATIENT: "Patient",
};

interface AuditEntry {
  _id: string;
  action: string;
  entity: string;
  entityId?: string;
  ip?: string;
  createdAt: string;
}

interface Props {
  staff: StaffDTO;
  departments: DepartmentDTO[];
  auditLogs: AuditEntry[];
}

function Initials({ name }: { name: string }) {
  const letters = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-xl font-bold text-primary">
      {letters}
    </div>
  );
}

export default function StaffDetailClient({ staff, departments, auditLogs }: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [current, setCurrent] = useState(staff);

  const dp = current.doctorProfile;

  return (
    <>
      <div className="space-y-6">
        {/* Back + title */}
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
            <Link href="/admin/staff"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Staff Profile</h2>
            <p className="text-sm text-muted-foreground">Full profile and activity log</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile card */}
          <Card className="lg:col-span-1">
            <CardContent className="p-6 flex flex-col items-center text-center gap-4">
              <Initials name={current.name} />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{current.name}</h3>
                <span className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_STYLE[current.role]}`}>
                  {ROLE_LABELS[current.role] ?? current.role}
                </span>
              </div>
              <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${current.isActive ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${current.isActive ? "bg-green-500" : "bg-red-500"}`} />
                {current.isActive ? "Active" : "Inactive"}
              </div>
              <Separator />
              <div className="w-full space-y-3 text-sm text-left">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-4 h-4 shrink-0" />
                  <span className="truncate">{current.email}</span>
                </div>
                {current.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{current.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Joined {formatDate(current.createdAt)}</span>
                </div>
              </div>
              <Button className="w-full" variant="outline" onClick={() => setSheetOpen(true)}>
                <Pencil className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </CardContent>
          </Card>

          {/* Role-specific info + activity */}
          <div className="lg:col-span-2 space-y-6">
            {/* Role info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {current.role === "DOCTOR" ? "Doctor Profile" : "Role Information"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {current.role === "DOCTOR" && dp ? (
                  <>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Department</p>
                        <p className="font-medium">{dp.department?.name ?? "—"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Specialization</p>
                        <p className="font-medium">{dp.specialization}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">License No</p>
                        <p className="font-medium font-mono text-xs">{dp.licenseNo}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Consultation Fee</p>
                        <p className="font-medium">₹{dp.consultationFee.toLocaleString("en-IN")}</p>
                      </div>
                    </div>
                    {dp.bio && (
                      <>
                        <Separator />
                        <div>
                          <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Bio</p>
                          <p className="text-sm">{dp.bio}</p>
                        </div>
                      </>
                    )}
                    {dp.availability.length > 0 && (
                      <>
                        <Separator />
                        <div>
                          <p className="text-muted-foreground text-xs uppercase tracking-wide mb-2">Availability</p>
                          <div className="space-y-1">
                            {dp.availability.map((av) => (
                              <div key={av.day} className="flex items-center gap-2 text-sm">
                                <span className="w-24 font-medium">{av.day}</span>
                                <div className="flex flex-wrap gap-1">
                                  {av.slots.map((s) => (
                                    <span key={s} className="bg-blue-50 text-blue-700 text-xs rounded px-1.5 py-0.5 font-mono">
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {current.shift && (
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Shift</p>
                        <p className="font-medium capitalize">{current.shift.toLowerCase()}</p>
                      </div>
                    )}
                    {current.section && (
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide mb-1">Section</p>
                        <p className="font-medium">{current.section}</p>
                      </div>
                    )}
                    {!current.shift && !current.section && (
                      <p className="text-muted-foreground text-sm">No additional role information.</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Activity log */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-muted-foreground" />
                  Activity Log
                </CardTitle>
              </CardHeader>
              <CardContent>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
                ) : (
                  <ol className="relative border-l border-border space-y-4 ml-2">
                    {auditLogs.map((log) => (
                      <li key={log._id} className="pl-4">
                        <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-muted" />
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">{log.action}</p>
                            <p className="text-xs text-muted-foreground">
                              {log.entity}
                              {log.entityId ? ` · ${log.entityId}` : ""}
                              {log.ip ? ` · ${log.ip}` : ""}
                            </p>
                          </div>
                          <time className="shrink-0 text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(log.createdAt)}
                          </time>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <StaffSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        departments={departments}
        editingStaff={current}
        onSuccess={() => {
          setSheetOpen(false);
          // Re-fetch by refreshing page (server component)
          window.location.reload();
        }}
      />
    </>
  );
}
