import Link from "next/link";
import { fetchAdminStats } from "@/lib/adminStats";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import DeptAppointmentsChart from "@/components/admin/DeptAppointmentsChart";
import BedOccupancyChart from "@/components/admin/BedOccupancyChart";
import {
  Stethoscope, Users, CalendarDays, FlaskConical,
  BedDouble, IndianRupee, UserPlus, CalendarPlus, BarChart3,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "success" | "warning" | "info"> = {
  PENDING:   "warning",
  CONFIRMED: "success",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  NO_SHOW:   "destructive",
};

export default async function AdminDashboardPage() {
  const stats = await fetchAdminStats();

  const statCards = [
    {
      label: "Total Doctors",
      value: stats.totalDoctors,
      icon: Stethoscope,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      sub: "Active practitioners",
    },
    {
      label: "Total Patients",
      value: stats.totalPatients,
      icon: Users,
      iconBg: "bg-green-50",
      iconColor: "text-green-600",
      sub: "Registered patients",
    },
    {
      label: "Today's Appointments",
      value: stats.todayAppointments,
      icon: CalendarDays,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-600",
      sub: "Scheduled for today",
    },
    {
      label: "Pending Lab Tests",
      value: stats.pendingLabTests,
      icon: FlaskConical,
      iconBg: "bg-yellow-50",
      iconColor: "text-yellow-600",
      sub: "Awaiting processing",
    },
    {
      label: "Beds Occupied",
      value: stats.bedsOccupied,
      icon: BedDouble,
      iconBg: "bg-red-50",
      iconColor: "text-red-600",
      sub: "Currently in use",
    },
    {
      label: "Monthly Revenue",
      value: `₹${stats.monthlyRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      sub: "Paid bills this month",
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/admin/staff/new">
              <UserPlus className="w-4 h-4 mr-1.5" />
              Add Staff
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/appointments/new">
              <CalendarPlus className="w-4 h-4 mr-1.5" />
              Book Appointment
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/reports">
              <BarChart3 className="w-4 h-4 mr-1.5" />
              View Reports
            </Link>
          </Button>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
                <div className={`p-2 rounded-full ${card.iconBg}`}>
                  <Icon className={`w-5 h-5 ${card.iconColor}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{card.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Appointments by Department</CardTitle>
          </CardHeader>
          <CardContent>
            <DeptAppointmentsChart data={stats.deptAppointments} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Bed Occupancy</CardTitle>
          </CardHeader>
          <CardContent>
            <BedOccupancyChart data={stats.bedOccupancy} />
            {stats.bedOccupancy.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t pt-3">
                {stats.bedOccupancy.map((w) => (
                  <div key={w.ward} className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-gray-700 capitalize">{w.ward.toLowerCase()}</span>
                    <span>{w.occupied}/{w.available + w.occupied + w.maintenance} occupied</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Appointments ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Recent Appointments</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Slot</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.recentAppointments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                    No appointments yet
                  </TableCell>
                </TableRow>
              ) : (
                stats.recentAppointments.map((a) => (
                  <TableRow key={a._id}>
                    <TableCell className="font-medium">{a.patient?.name ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{a.doctor?.name ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{a.department?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(a.date)}</TableCell>
                    <TableCell className="text-sm font-mono">{a.timeSlot}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[a.status] ?? "default"} className="text-xs">
                        {a.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
