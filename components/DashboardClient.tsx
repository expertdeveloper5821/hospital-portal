"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatTime } from "@/lib/utils";
import type { DashboardStats } from "@/types";
import { Users, CalendarDays, Stethoscope, Clock } from "lucide-react";

interface DashboardClientProps {
  userName: string;
}

export default function DashboardClient({ userName }: DashboardClientProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((r) => r.json())
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: "Active Patients",      value: stats?.totalPatients ?? 0,      icon: Users,       color: "text-blue-600 bg-blue-50"   },
    { label: "Available Doctors",    value: stats?.totalDoctors ?? 0,        icon: Stethoscope, color: "text-green-600 bg-green-50" },
    { label: "Today's Appointments", value: stats?.todayAppointments ?? 0,   icon: CalendarDays,color: "text-purple-600 bg-purple-50"},
    { label: "Pending Appointments", value: stats?.pendingAppointments ?? 0, icon: Clock,       color: "text-orange-600 bg-orange-50"},
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900">Welcome back, {userName}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-16 bg-gray-100 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Welcome back, {userName}</h2>
        <p className="text-muted-foreground mt-1">{formatDate(new Date())}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Patients</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.recentPatients?.length ? (
              <p className="text-muted-foreground text-sm">No patients registered yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.recentPatients.map((p) => (
                  <div key={p._id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium text-sm">{p.user?.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{p.bloodGroup}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize text-xs">
                      {p.gender}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Upcoming Appointments</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.upcomingAppointments?.length ? (
              <p className="text-muted-foreground text-sm">No upcoming appointments.</p>
            ) : (
              <div className="space-y-3">
                {stats.upcomingAppointments.map((a) => (
                  <div key={a._id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium text-sm">{a.patient?.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.doctor?.name ?? "—"} · {formatTime(a.date)}
                      </p>
                    </div>
                    <Badge variant="info" className="capitalize text-xs">
                      {a.type}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
