"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { differenceInYears, parseISO } from "date-fns";
import {
  ArrowLeft, User, Activity, FlaskConical, Pill, File,
  ClipboardList, Loader2, AlertCircle, Plus, X, Check,
} from "lucide-react";
import OverviewTab from "./tabs/OverviewTab";
import VisitHistoryTab from "./tabs/VisitHistoryTab";
import LabResultsTab from "./tabs/LabResultsTab";
import PrescriptionsTab from "./tabs/PrescriptionsTab";
import DocumentsTab from "./tabs/DocumentsTab";

interface ProfileData {
  name: string;
  email: string;
  phone: string;
  profilePhoto: string | null;
  dob: string | null;
  gender: string | null;
  bloodGroup: string | null;
  address: string | null;
  emergencyContact: { name: string; phone: string; relation: string } | null;
  allergies: string[];
  chronicConditions: string[];
  currentMeds: { name: string; dosage: string; frequency: string }[];
  totalVisits: number;
  lastVisit: string | null;
}

const TABS = [
  { id: "overview",      label: "Overview",      Icon: User },
  { id: "visits",        label: "Visit History",  Icon: Activity },
  { id: "labs",          label: "Lab Results",    Icon: FlaskConical },
  { id: "prescriptions", label: "Prescriptions",  Icon: Pill },
  { id: "documents",     label: "Documents",      Icon: File },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function PatientDetailClient({ patientId }: { patientId: string }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const loaded = useRef<Record<string, boolean>>({ overview: false });

  // Quick note state
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/doctor/patients/${patientId}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d) => {
        // Flatten nested profile sub-object
        const flat: ProfileData = {
          name:             d.name,
          email:            d.email,
          phone:            d.phone,
          profilePhoto:     d.profilePhoto,
          dob:              d.profile?.dob ?? null,
          gender:           d.profile?.gender ?? null,
          bloodGroup:       d.profile?.bloodGroup ?? null,
          address:          d.profile?.address ?? null,
          emergencyContact: d.profile?.emergencyContact ?? null,
          allergies:        d.profile?.allergies ?? [],
          chronicConditions:d.profile?.chronicConditions ?? [],
          currentMeds:      d.currentMeds ?? [],
          totalVisits:      d.totalVisits,
          lastVisit:        d.lastVisit,
        };
        setProfile(flat);
        loaded.current.overview = true;
      })
      .catch(() => setError("Could not load patient profile."))
      .finally(() => setLoading(false));
  }, [patientId]);

  function handleTabChange(id: TabId) {
    setActiveTab(id);
    loaded.current[id] = true;
  }

  async function saveNote() {
    if (!noteText.trim()) return;
    setNoteSaving(true);
    try {
      const res = await fetch(`/api/doctor/patients/${patientId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: noteText }),
      });
      if (!res.ok) throw new Error();
      setNoteText("");
      setNoteOpen(false);
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 3000);
    } finally {
      setNoteSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex items-center gap-2 text-red-600 text-sm p-6">
        <AlertCircle className="w-4 h-4" /> {error || "Patient not found."}
      </div>
    );
  }

  const age = profile.dob ? differenceInYears(new Date(), parseISO(profile.dob)) : null;

  function initials(name: string) {
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
        <Link href="/doctor/patients" className="text-gray-400 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>

        {/* Avatar + name */}
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0 overflow-hidden">
          {profile.profilePhoto ? (
            <img src={profile.profilePhoto} alt={profile.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-blue-700 font-semibold text-sm">{initials(profile.name)}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-gray-900 truncate">{profile.name}</h1>
          <p className="text-xs text-gray-400">
            {[age ? `${age} yrs` : null, profile.gender, profile.bloodGroup].filter(Boolean).join(" · ")}
            {" · "}{profile.totalVisits} visit{profile.totalVisits !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Quick note button */}
        <button
          onClick={() => setNoteOpen(true)}
          className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Quick Note
        </button>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-100 px-6">
        <nav className="flex gap-0 overflow-x-auto">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => handleTabChange(id)}
              className={`flex items-center gap-1.5 text-sm px-4 py-3.5 border-b-2 whitespace-nowrap transition-colors ${
                activeTab === id
                  ? "border-blue-600 text-blue-600 font-medium"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="p-6 max-w-5xl mx-auto">
        {activeTab === "overview" && <OverviewTab profile={profile} />}
        {activeTab === "visits" && <VisitHistoryTab patientId={patientId} />}
        {activeTab === "labs" && <LabResultsTab patientId={patientId} />}
        {activeTab === "prescriptions" && <PrescriptionsTab patientId={patientId} patientName={profile.name} />}
        {activeTab === "documents" && <DocumentsTab patientId={patientId} />}
      </div>

      {/* Quick Note modal */}
      {noteOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-blue-500" /> Quick Note
              </h3>
              <button onClick={() => setNoteOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter clinical note…"
              rows={4}
              className="w-full text-sm border border-gray-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={() => setNoteOpen(false)}
                className="text-sm px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={saveNote}
                disabled={noteSaving || !noteText.trim()}
                className="flex items-center gap-1.5 text-sm px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {noteSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Note saved toast */}
      {noteSaved && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-green-600 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">
          <Check className="w-4 h-4" /> Note saved
        </div>
      )}
    </div>
  );
}
