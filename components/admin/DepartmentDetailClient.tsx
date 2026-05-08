"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Stethoscope, CalendarDays, Users } from "lucide-react";

interface Doctor {
  _id: string;
  specialization: string;
  licenseNo: string;
  consultationFee: number;
  monthlyAppointments: number;
  user: { _id: string; name: string; email: string } | null;
}

interface Department {
  _id: string;
  name: string;
  description?: string;
  headDoctor?: { _id: string; name: string; email: string } | null;
}

interface Props {
  department: Department;
  doctors: Doctor[];
  apptStats: Record<string, number>;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:   "warning",
  CONFIRMED: "success",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  NO_SHOW:   "destructive",
};

export default function DepartmentDetailClient({ department, doctors, apptStats }: Props) {
  const totalThisMonth = Object.values(apptStats).reduce((s, n) => s + n, 0);

  const statuses = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"];

  return (
    <div className="space-y-6">
      {/* Back + header */}
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="h-8 w-8">
          <Link href="/admin/departments">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{department.name}</h2>
          {department.description && (
            <p className="text-sm text-muted-foreground">{department.description}</p>
          )}
        </div>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{doctors.length}</p>
              <p className="text-xs text-muted-foreground">Doctors</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 bg-violet-50 rounded-lg flex items-center justify-center">
              <CalendarDays className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalThisMonth}</p>
              <p className="text-xs text-muted-foreground">Appointments this month</p>
            </div>
          </CardContent>
        </Card>
        {department.headDoctor && (
          <Card className="sm:col-span-1 col-span-2">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center">
                <Stethoscope className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-semibold">{department.headDoctor.name}</p>
                <p className="text-xs text-muted-foreground">Head Doctor</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Monthly appointment breakdown */}
      {totalThisMonth > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Appointment Status — This Month</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {statuses.map((s) => (
              apptStats[s] ? (
                <div key={s} className="flex items-center gap-2">
                  <Badge variant={(STATUS_COLORS[s] ?? "default") as any} className="text-xs">
                    {s}
                  </Badge>
                  <span className="text-sm font-medium">{apptStats[s]}</span>
                </div>
              ) : null
            ))}
          </CardContent>
        </Card>
      )}

      <Separator />

      {/* Doctors table */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-3">
          Doctors in {department.name}
        </h3>
        {doctors.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border rounded-lg">
            <Stethoscope className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm">No doctors assigned to this department yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Specialization</TableHead>
                  <TableHead>License No</TableHead>
                  <TableHead className="text-right">Fee (₹)</TableHead>
                  <TableHead className="text-right">Appts This Month</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctors.map((doc) => (
                  <TableRow key={doc._id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{doc.user?.name ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{doc.user?.email}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{doc.specialization}</TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">{doc.licenseNo}</TableCell>
                    <TableCell className="text-right font-medium">
                      {doc.consultationFee.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={`text-sm font-semibold ${doc.monthlyAppointments > 0 ? "text-primary" : "text-muted-foreground"}`}>
                        {doc.monthlyAppointments}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
