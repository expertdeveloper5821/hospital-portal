"use client";

import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface KeyCount  { _id: string; count: number; }
interface BucketRow { _id: number | string; count: number; }

interface Data {
  byGender:     KeyCount[];
  byBloodGroup: KeyCount[];
  byAge:        BucketRow[];
}

const GENDER_COLORS: Record<string, string> = {
  MALE: "#6366f1", FEMALE: "#ec4899", OTHER: "#f59e0b",
};

const AGE_LABELS: Record<string | number, string> = {
  0: "0–17", 18: "18–29", 30: "30–44", 45: "45–59", 60: "60–74", 75: "75+", Unknown: "Unknown",
};

export default function PatientsReport({ from, to }: { from: string; to: string }) {
  const [data,    setData]    = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/reports/patients?from=${from}&to=${to}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [from, to]);

  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>;
  if (!data)   return <div className="py-20 text-center text-sm text-destructive">Failed to load data</div>;

  const total   = data.byGender.reduce((s, r) => s + r.count, 0);
  const ageData = data.byAge.map((b) => ({
    name:  AGE_LABELS[b._id] ?? String(b._id),
    count: b.count,
  }));

  return (
    <div className="space-y-6">
      {/* Total registered */}
      <Card className="sm:w-48">
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Registered in Period</p>
          <p className="text-2xl font-bold mt-1">{total}</p>
        </CardContent>
      </Card>

      {/* Gender + Blood Group */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Gender Distribution</CardTitle></CardHeader>
          <CardContent>
            {data.byGender.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={data.byGender}
                    dataKey="count"
                    nameKey="_id"
                    cx="50%" cy="45%"
                    innerRadius={55}
                    outerRadius={80}
                  >
                    {data.byGender.map((e) => (
                      <Cell key={e._id} fill={GENDER_COLORS[e._id] ?? "#94a3b8"} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Blood Group Distribution</CardTitle></CardHeader>
          <CardContent>
            {data.byBloodGroup.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={data.byBloodGroup}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Age groups */}
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Age Group Distribution</CardTitle></CardHeader>
        <CardContent>
          {ageData.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No data</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
