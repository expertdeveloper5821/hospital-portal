"use client";

import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatusRow { _id: string; count: number; }
interface DeptRow   { _id: string; count: number; name?: string; }
interface DoctorRow { _id: string; count: number; name?: string; }

interface Data {
  byStatus: StatusRow[];
  byDept:   DeptRow[];
  byDoctor: DoctorRow[];
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:   "#f59e0b",
  CONFIRMED: "#10b981",
  COMPLETED: "#6366f1",
  CANCELLED: "#ef4444",
  NO_SHOW:   "#f97316",
};

export default function AppointmentsReport({ from, to }: { from: string; to: string }) {
  const [data,    setData]    = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/reports/appointments?from=${from}&to=${to}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [from, to]);

  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>;
  if (!data)   return <div className="py-20 text-center text-sm text-destructive">Failed to load data</div>;

  const total     = data.byStatus.reduce((s, r) => s + r.count, 0);
  const completed = data.byStatus.find((r) => r._id === "COMPLETED")?.count ?? 0;
  const cancelled = data.byStatus.find((r) => r._id === "CANCELLED")?.count ?? 0;
  const noShow    = data.byStatus.find((r) => r._id === "NO_SHOW")?.count   ?? 0;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total",     value: total },
          { label: "Completed", value: completed },
          { label: "Cancelled", value: cancelled },
          { label: "No Show",   value: noShow },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-xl font-bold mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">By Department</CardTitle></CardHeader>
          <CardContent>
            {data.byDept.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.byDept} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">By Status</CardTitle></CardHeader>
          <CardContent>
            {data.byStatus.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={data.byStatus} dataKey="count" nameKey="_id" cx="50%" cy="45%" outerRadius={85} label>
                    {data.byStatus.map((entry) => (
                      <Cell key={entry._id} fill={STATUS_COLORS[entry._id] ?? "#94a3b8"} />
                    ))}
                  </Pie>
                  <Legend formatter={(v) => v} />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top doctors */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Top 10 Doctors by Appointments</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="text-left py-1 font-medium">#</th>
                <th className="text-left py-1 font-medium">Doctor</th>
                <th className="text-right py-1 font-medium">Appointments</th>
              </tr>
            </thead>
            <tbody>
              {data.byDoctor.length === 0 ? (
                <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">No data</td></tr>
              ) : data.byDoctor.map((d, i) => (
                <tr key={String(d._id)} className="border-b last:border-0">
                  <td className="py-2 text-muted-foreground w-8">{i + 1}</td>
                  <td className="py-2 font-medium">{d.name ?? "—"}</td>
                  <td className="py-2 text-right">{d.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
