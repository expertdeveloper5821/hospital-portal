"use client";

import { differenceInYears, format, parseISO } from "date-fns";
import { Phone, Mail, Droplets, Heart, User, AlertCircle, Pill } from "lucide-react";

interface CurrentMed {
  name: string;
  dosage: string;
  frequency: string;
}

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
  currentMeds: CurrentMed[];
}

export default function OverviewTab({ profile }: { profile: ProfileData }) {
  const age = profile.dob
    ? differenceInYears(new Date(), parseISO(profile.dob))
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Personal info */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-blue-500" /> Personal Information
        </h3>
        <div className="space-y-2.5 text-sm">
          <Row label="Full Name" value={profile.name} />
          <Row label="Date of Birth" value={profile.dob ? `${format(parseISO(profile.dob), "dd MMM yyyy")} (${age} yrs)` : "—"} />
          <Row label="Gender" value={profile.gender ?? "—"} />
          <Row label="Address" value={profile.address ?? "—"} />
          <div className="flex items-center gap-2 text-gray-600">
            <Mail className="w-3.5 h-3.5 text-gray-400" />
            <span>{profile.email}</span>
          </div>
          {profile.phone && (
            <div className="flex items-center gap-2 text-gray-600">
              <Phone className="w-3.5 h-3.5 text-gray-400" />
              <span>{profile.phone}</span>
            </div>
          )}
        </div>
      </div>

      {/* Emergency contact */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Phone className="w-4 h-4 text-orange-500" /> Emergency Contact
        </h3>
        {profile.emergencyContact ? (
          <div className="space-y-2.5 text-sm">
            <Row label="Name" value={profile.emergencyContact.name} />
            <Row label="Relation" value={profile.emergencyContact.relation} />
            <Row label="Phone" value={profile.emergencyContact.phone} />
          </div>
        ) : (
          <p className="text-sm text-gray-400 italic">No emergency contact recorded.</p>
        )}
      </div>

      {/* Medical info */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Droplets className="w-4 h-4 text-red-400" /> Medical Summary
        </h3>
        <div className="space-y-3 text-sm">
          <Row label="Blood Group" value={profile.bloodGroup ?? "—"} />

          <div>
            <p className="text-xs text-gray-400 mb-1.5">Allergies</p>
            {profile.allergies.length ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.allergies.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-xs">
                    <AlertCircle className="w-3 h-3" /> {a}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-gray-400 italic text-xs">None recorded</span>
            )}
          </div>

          <div>
            <p className="text-xs text-gray-400 mb-1.5">Chronic Conditions</p>
            {profile.chronicConditions.length ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.chronicConditions.map((c) => (
                  <span key={c} className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs">
                    {c}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-gray-400 italic text-xs">None recorded</span>
            )}
          </div>
        </div>
      </div>

      {/* Current medications */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Pill className="w-4 h-4 text-purple-500" /> Current Medications
        </h3>
        {profile.currentMeds.length ? (
          <ul className="space-y-2">
            {profile.currentMeds.map((m, i) => (
              <li key={i} className="text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                <span className="font-medium text-gray-800">{m.name}</span>
                {m.dosage && <span className="text-gray-500 ml-1.5 text-xs">{m.dosage}</span>}
                {m.frequency && <span className="text-gray-400 ml-1 text-xs">· {m.frequency}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-400 italic">No active prescriptions.</p>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-xs text-gray-400 w-28 shrink-0 mt-0.5">{label}</span>
      <span className="text-gray-700">{value}</span>
    </div>
  );
}
