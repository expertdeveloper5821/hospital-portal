"use client";

import { useState, useCallback } from "react";
import type { PatientDTO, PaginatedResponse } from "@/types";

export function usePatients() {
  const [patients, setPatients] = useState<PatientDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  const fetchPatients = useCallback(async (params?: { page?: number; search?: string; status?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (params?.page) query.set("page", String(params.page));
      if (params?.search) query.set("search", params.search);
      if (params?.status) query.set("status", params.status);

      const res = await fetch(`/api/patients?${query.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch patients");

      const data: PaginatedResponse<PatientDTO> = await res.json();
      setPatients(data.data);
      setPagination({ total: data.total, page: data.page, totalPages: data.totalPages });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  const createPatient = useCallback(async (payload: Partial<PatientDTO>) => {
    const res = await fetch("/api/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? "Failed to create patient");
    }
    return res.json() as Promise<PatientDTO>;
  }, []);

  return { patients, loading, error, pagination, fetchPatients, createPatient };
}
