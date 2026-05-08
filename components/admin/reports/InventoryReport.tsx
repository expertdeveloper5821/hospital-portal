"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface Summary {
  total:         number;
  stockValue:    number;
  lowCount:      number;
  expiringCount: number;
}

interface MedItem {
  _id:              string;
  name:             string;
  genericName?:     string;
  category:         string;
  stock:            number;
  unit:             string;
  lowStockThreshold?: number;
  pricePerUnit?:    number;
  expiryDate?:      string;
}

interface Data {
  summary:      Summary;
  lowStock:     MedItem[];
  expiringSoon: MedItem[];
}

export default function InventoryReport() {
  const [data,    setData]    = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/reports/medicines")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-20 text-center text-sm text-muted-foreground">Loading…</div>;
  if (!data)   return <div className="py-20 text-center text-sm text-destructive">Failed to load data</div>;

  const { summary, lowStock, expiringSoon } = data;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Medicines", value: summary.total,                                                   warn: false },
          { label: "Stock Value",     value: `₹${summary.stockValue.toLocaleString("en-IN")}`,               warn: false },
          { label: "Low Stock",       value: summary.lowCount,                                                warn: summary.lowCount      > 0 },
          { label: "Expiring (30d)",  value: summary.expiringCount,                                          warn: summary.expiringCount > 0 },
        ].map(({ label, value, warn }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className={`text-xl font-bold mt-1 ${warn ? "text-destructive" : ""}`}>{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Low stock */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-amber-600">
            Low Stock ({lowStock.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="text-left py-2 font-medium">Medicine</th>
                <th className="text-left py-2 font-medium">Category</th>
                <th className="text-right py-2 font-medium">Stock</th>
                <th className="text-right py-2 font-medium">Threshold</th>
              </tr>
            </thead>
            <tbody>
              {lowStock.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted-foreground">
                    All medicines are adequately stocked
                  </td>
                </tr>
              ) : lowStock.map((m) => (
                <tr key={m._id} className="border-b last:border-0">
                  <td className="py-2">
                    <p className="font-medium">{m.name}</p>
                    {m.genericName && <p className="text-xs text-muted-foreground">{m.genericName}</p>}
                  </td>
                  <td className="py-2 text-muted-foreground text-sm">{m.category}</td>
                  <td className="py-2 text-right">
                    <Badge variant="destructive" className="text-xs tabular-nums">
                      {m.stock} {m.unit}
                    </Badge>
                  </td>
                  <td className="py-2 text-right text-muted-foreground">{m.lowStockThreshold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Expiring soon */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-red-600">
            Expiring Within 30 Days ({expiringSoon.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="text-left py-2 font-medium">Medicine</th>
                <th className="text-left py-2 font-medium">Category</th>
                <th className="text-right py-2 font-medium">Stock</th>
                <th className="text-right py-2 font-medium">Expiry Date</th>
              </tr>
            </thead>
            <tbody>
              {expiringSoon.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-muted-foreground">
                    No medicines expiring within 30 days
                  </td>
                </tr>
              ) : expiringSoon.map((m) => (
                <tr key={m._id} className="border-b last:border-0">
                  <td className="py-2">
                    <p className="font-medium">{m.name}</p>
                    {m.genericName && <p className="text-xs text-muted-foreground">{m.genericName}</p>}
                  </td>
                  <td className="py-2 text-muted-foreground text-sm">{m.category}</td>
                  <td className="py-2 text-right text-muted-foreground tabular-nums">
                    {m.stock} {m.unit}
                  </td>
                  <td className="py-2 text-right">
                    <span className="text-red-600 font-medium text-xs">
                      {m.expiryDate ? formatDate(m.expiryDate) : "—"}
                    </span>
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
