"use client";

import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import type { BedOccupancy } from "@/lib/adminStats";

const COLORS = { available: "#22c55e", occupied: "#ef4444", maintenance: "#f59e0b" };

export default function BedOccupancyChart({ data }: { data: BedOccupancy[] }) {
  const totals = data.reduce(
    (acc, w) => ({
      available:   acc.available   + w.available,
      occupied:    acc.occupied    + w.occupied,
      maintenance: acc.maintenance + w.maintenance,
    }),
    { available: 0, occupied: 0, maintenance: 0 }
  );

  const pieData = [
    { name: "Available",   value: totals.available,   color: COLORS.available },
    { name: "Occupied",    value: totals.occupied,    color: COLORS.occupied },
    { name: "Maintenance", value: totals.maintenance, color: COLORS.maintenance },
  ].filter((d) => d.value > 0);

  if (pieData.length === 0) {
    return (
      <div className="flex items-center justify-center h-56 text-sm text-muted-foreground">
        No bed data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={pieData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={3}
          dataKey="value"
        >
          {pieData.map((entry, index) => (
            <Cell key={index} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 13 }}
          formatter={(value, name) => [`${value} beds`, String(name)]}
        />
        <Legend
          iconType="circle"
          iconSize={10}
          formatter={(value) => <span style={{ fontSize: 12 }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
