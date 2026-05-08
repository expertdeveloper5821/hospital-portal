"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { downloadCSV } from "@/lib/utils";

interface LabRow {
  _id:        string;
  total:      number;
  completed:  number;
  pending:    number;
  processing: number;
  abnormal:   number;
  critical:   number;
}

export default function LabReport({ from, to }: { from: string; to: string }) {
  const [rows,    setRows]    = useState<LabRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/reports/lab?from=${from}&to=${to}`)
      .then((r) => r.json())
      .then((d) => { setRows(d.rows); setLoading(false); })
      .catch(() => setLoading(false));
  }, [from, to]);

  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>;

  const total     = rows.reduce((s, r) => s + r.total, 0);
  const completed = rows.reduce((s, r) => s + r.completed, 0);
  const pending   = rows.reduce((s, r) => s + r.pending, 0);
  const critical  = rows.reduce((s, r) => s + r.critical, 0);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Tests", value: total },
          { label: "Completed",   value: completed },
          { label: "Pending",     value: pending },
          { label: "Critical",    value: critical },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-xl font-bold mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Test Breakdown</CardTitle>
          <Button
            variant="outline" size="sm" className="h-7 text-xs gap-1"
            onClick={() => downloadCSV("lab-tests.csv", rows.map((r) => ({
              "Test Name":  r._id,
              Total:        r.total,
              Completed:    r.completed,
              Pending:      r.pending,
              Processing:   r.processing,
              Abnormal:     r.abnormal,
              Critical:     r.critical,
            })))}
          >
            <Download className="w-3 h-3" /> CSV
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm min-w-[620px]">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="text-left py-2 font-medium">Test Name</th>
                <th className="text-right py-2 font-medium">Total</th>
                <th className="text-right py-2 font-medium">Completed</th>
                <th className="text-right py-2 font-medium">Pending</th>
                <th className="text-right py-2 font-medium">Processing</th>
                <th className="text-right py-2 font-medium">Abnormal</th>
                <th className="text-right py-2 font-medium text-red-600">Critical</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground">No lab tests in this period</td>
                </tr>
              ) : rows.map((r) => (
                <tr key={r._id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="py-2 font-medium">{r._id}</td>
                  <td className="py-2 text-right">{r.total}</td>
                  <td className="py-2 text-right text-green-600">{r.completed}</td>
                  <td className="py-2 text-right text-amber-600">{r.pending}</td>
                  <td className="py-2 text-right text-blue-600">{r.processing}</td>
                  <td className="py-2 text-right text-orange-600">{r.abnormal}</td>
                  <td className={`py-2 text-right font-semibold ${r.critical > 0 ? "text-red-600" : "text-muted-foreground"}`}>
                    {r.critical}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
