"use client";

import { useEffect, useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { Loader2, CheckCircle, Clock, AlertCircle } from "lucide-react";

interface MedItem {
  name: string; dosage: string; frequency: string; duration: string;
  instructions: string; timeSlots: string[]; administeredAt: string[]; dispensed: boolean;
}

interface Prescription {
  prescriptionId: string; diagnosis: string; doctorName: string;
  pharmacyStatus: string; createdAt: string; medicines: MedItem[];
}

export default function MedicationsTab({ patientId }: { patientId: string }) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading]             = useState(true);
  const [administering, setAdministering] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/nurse/patients/${patientId}/medications`)
      .then((r) => r.ok ? r.json() : [])
      .then(setPrescriptions)
      .finally(() => setLoading(false));
  }, [patientId]);

  async function markAdministered(prescriptionId: string, medicineName: string) {
    const key = `${prescriptionId}:${medicineName}`;
    setAdministering(key);
    try {
      const res = await fetch(`/api/nurse/medications/${prescriptionId}/administer`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ medicineName }),
      });
      if (res.ok) {
        const upd = await res.json();
        setPrescriptions((prev) =>
          prev.map((p) =>
            p.prescriptionId !== prescriptionId ? p : {
              ...p,
              medicines: p.medicines.map((m) =>
                m.name.toLowerCase() === medicineName.toLowerCase()
                  ? { ...m, administeredAt: upd.administeredAt }
                  : m
              ),
            }
          )
        );
      }
    } finally {
      setAdministering(null);
    }
  }

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-gray-300" /></div>;
  }

  if (!prescriptions.length) {
    return <p className="text-center text-sm text-gray-400 py-16">No prescriptions found</p>;
  }

  const now = new Date();
  const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      {prescriptions.map((rx) => {
        const todayAdministrations = (slot: MedItem) =>
          slot.administeredAt.filter((t) => isToday(parseISO(t)));

        return (
          <div key={rx.prescriptionId} className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-50 bg-gray-50">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{rx.diagnosis}</p>
                  <p className="text-xs text-gray-400">Dr. {rx.doctorName} · {format(parseISO(rx.createdAt), "dd MMM yyyy")}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  rx.pharmacyStatus === "FULFILLED" ? "bg-green-100 text-green-700" :
                  rx.pharmacyStatus === "PARTIAL"   ? "bg-amber-100 text-amber-700" :
                                                      "bg-blue-100 text-blue-700"
                }`}>
                  {rx.pharmacyStatus}
                </span>
              </div>
            </div>

            <div className="divide-y divide-gray-50">
              {rx.medicines.map((med) => {
                const todayGiven = todayAdministrations(med);
                const expectedDoses = med.timeSlots.length || 1;
                const dueSlots = med.timeSlots.filter((slot) => {
                  // slot is due if past and count of administrations this session < total given
                  return slot <= nowHHMM && todayGiven.length < expectedDoses;
                });
                const isDue = dueSlots.length > 0;
                const lastAdministered = med.administeredAt.length > 0
                  ? parseISO(med.administeredAt[med.administeredAt.length - 1])
                  : null;
                const key = `${rx.prescriptionId}:${med.name}`;

                return (
                  <div key={med.name} className={`px-5 py-4 ${isDue ? "bg-amber-50" : ""}`}>
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-gray-900">{med.name}</p>
                          {!med.dispensed && (
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">Not dispensed</span>
                          )}
                          {isDue && (
                            <span className="text-xs px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 flex items-center gap-1">
                              <Clock className="w-3 h-3" />Due
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{med.dosage} · {med.frequency} · {med.duration}</p>
                        {med.instructions && <p className="text-xs text-gray-400 mt-0.5">{med.instructions}</p>}

                        {/* Time slots */}
                        {med.timeSlots.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {med.timeSlots.map((slot, i) => {
                              const administered = i < todayGiven.length;
                              return (
                                <span
                                  key={slot}
                                  className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                    administered
                                      ? "bg-green-100 text-green-700"
                                      : slot <= nowHHMM
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-gray-100 text-gray-500"
                                  }`}
                                >
                                  {administered && <CheckCircle className="w-3 h-3" />}
                                  {slot}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {lastAdministered && (
                          <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3 text-green-500" />
                            Last given {format(lastAdministered, "HH:mm")} today
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => markAdministered(rx.prescriptionId, med.name)}
                        disabled={administering === key}
                        className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                          isDue
                            ? "bg-blue-600 text-white hover:bg-blue-700"
                            : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                        } disabled:opacity-50`}
                      >
                        {administering === key
                          ? <Loader2 className="w-3 h-3 animate-spin" />
                          : <CheckCircle className="w-3 h-3" />}
                        Mark Given
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
