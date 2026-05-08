"use client";

import { useState } from "react";
import { subDays, format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RevenueReport      from "@/components/admin/reports/RevenueReport";
import AppointmentsReport from "@/components/admin/reports/AppointmentsReport";
import PatientsReport     from "@/components/admin/reports/PatientsReport";
import LabReport          from "@/components/admin/reports/LabReport";
import InventoryReport    from "@/components/admin/reports/InventoryReport";

export default function ReportsPage() {
  const [from, setFrom] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [to,   setTo]   = useState(format(new Date(), "yyyy-MM-dd"));
  const today           = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Reports</h2>
          <p className="text-sm text-muted-foreground">Analytics and insights</p>
        </div>
        <div className="sm:ml-auto flex items-center gap-2 flex-wrap">
          <label className="text-sm text-muted-foreground">From</label>
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <label className="text-sm text-muted-foreground">to</label>
          <input
            type="date"
            value={to}
            min={from}
            max={today}
            onChange={(e) => setTo(e.target.value)}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <Tabs defaultValue="revenue">
        <TabsList>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
          <TabsTrigger value="patients">Patients</TabsTrigger>
          <TabsTrigger value="lab">Lab Tests</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue"      className="mt-4"><RevenueReport      from={from} to={to} /></TabsContent>
        <TabsContent value="appointments" className="mt-4"><AppointmentsReport from={from} to={to} /></TabsContent>
        <TabsContent value="patients"     className="mt-4"><PatientsReport     from={from} to={to} /></TabsContent>
        <TabsContent value="lab"          className="mt-4"><LabReport          from={from} to={to} /></TabsContent>
        <TabsContent value="inventory"    className="mt-4"><InventoryReport /></TabsContent>
      </Tabs>
    </div>
  );
}
