"use client";

import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { downloadCSV } from "@/lib/utils";

interface DailyRow  { _id: string; revenue: number; count: number; }
interface GroupRow   { _id: string; total: number; count: number; }

interface Data {
  daily:    DailyRow[];
  byStatus: GroupRow[];
  byMode:   GroupRow[];
}

export default function RevenueReport({ from, to }: { from: string; to: string }) {
  const [data,    setData]    = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/reports/revenue?from=${from}&to=${to}`)
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [from, to]);

  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>;
  if (!data)   return <div className="py-20 text-center text-sm text-destructive">Failed to load data</div>;

  const totalRevenue = data.daily.reduce((s, d) => s + d.revenue, 0);
  const totalBills   = data.daily.reduce((s, d) => s + d.count, 0);
  const paidRow      = data.byStatus.find((s) => s._id === "PAID");
  const pendingRow   = data.byStatus.find((s) => s._id === "PENDING");

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue",   value: `₹${totalRevenue.toLocaleString("en-IN")}` },
          { label: "Total Bills",     value: totalBills },
          { label: "Paid",            value: `₹${(paidRow?.total    ?? 0).toLocaleString("en-IN")}` },
          { label: "Pending",         value: `₹${(pendingRow?.total ?? 0).toLocaleString("en-IN")}` },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-xl font-bold mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Line chart */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Daily Revenue</CardTitle>
          <Button
            variant="outline" size="sm" className="h-7 text-xs gap-1"
            onClick={() => downloadCSV("revenue.csv", data.daily.map((d) => ({
              Date: d._id, Revenue: d.revenue, Bills: d.count,
            })))}
          >
            <Download className="w-3 h-3" /> CSV
          </Button>
        </CardHeader>
        <CardContent>
          {data.daily.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No bills in this period</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString("en-IN")}`, "Revenue"]} />
                <Line type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* By status + by payment mode */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">By Status</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-1 font-medium">Status</th>
                  <th className="text-right py-1 font-medium">Amount</th>
                  <th className="text-right py-1 font-medium">Bills</th>
                </tr>
              </thead>
              <tbody>
                {data.byStatus.length === 0 ? (
                  <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">No data</td></tr>
                ) : data.byStatus.map((s) => (
                  <tr key={s._id} className="border-b last:border-0">
                    <td className="py-2">{s._id}</td>
                    <td className="py-2 text-right font-medium">₹{s.total.toLocaleString("en-IN")}</td>
                    <td className="py-2 text-right text-muted-foreground">{s.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">By Payment Mode</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="text-left py-1 font-medium">Mode</th>
                  <th className="text-right py-1 font-medium">Amount</th>
                  <th className="text-right py-1 font-medium">Bills</th>
                </tr>
              </thead>
              <tbody>
                {data.byMode.length === 0 ? (
                  <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">No paid bills</td></tr>
                ) : data.byMode.map((m) => (
                  <tr key={m._id} className="border-b last:border-0">
                    <td className="py-2">{m._id ?? "—"}</td>
                    <td className="py-2 text-right font-medium">₹{m.total.toLocaleString("en-IN")}</td>
                    <td className="py-2 text-right text-muted-foreground">{m.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
