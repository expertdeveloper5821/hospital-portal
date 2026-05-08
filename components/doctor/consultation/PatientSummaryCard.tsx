"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateAge } from "@/lib/utils";
import { User, ExternalLink } from "lucide-react";

interface PatientProfile {
  dob:               string;
  gender:            string;
  bloodGroup:        string;
  allergies:         string[];
  chronicConditions: string[];
}

interface Props {
  patientId:     string;
  name:          string;
  email:         string;
  profilePhoto:  string | null;
  profile:       PatientProfile | null;
  prevVisitCount: number;
  appointmentReason: string;
}

export default function PatientSummaryCard({
  patientId,
  name,
  email,
  profilePhoto,
  profile,
  prevVisitCount,
  appointmentReason,
}: Props) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Patient Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-start gap-4">
          {/* Avatar */}
          {profilePhoto ? (
            <img
              src={profilePhoto}
              alt={name}
              className="w-16 h-16 rounded-full object-cover border shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center border shrink-0">
              <User className="w-7 h-7 text-primary" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
                <p className="text-sm text-muted-foreground">{email}</p>
              </div>
              <Link
                href={`/doctor/patients/${patientId}`}
                className="text-xs flex items-center gap-1 text-primary hover:underline"
              >
                Previous visits: {prevVisitCount}
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {/* Key demographics */}
            {profile && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-sm text-muted-foreground">
                <span><strong className="text-gray-700">Age:</strong> {calculateAge(profile.dob)} yrs</span>
                <span><strong className="text-gray-700">Gender:</strong> {profile.gender}</span>
                <span><strong className="text-gray-700">Blood Group:</strong> {profile.bloodGroup}</span>
              </div>
            )}

            {/* Chief complaint */}
            {appointmentReason && (
              <p className="mt-2 text-sm">
                <strong className="text-gray-700">Chief complaint: </strong>
                {appointmentReason}
              </p>
            )}
          </div>
        </div>

        {/* Allergies + chronic conditions */}
        {profile && (
          <div className="mt-4 space-y-2">
            {profile.allergies.length > 0 && (
              <div className="flex items-start gap-2 flex-wrap">
                <span className="text-xs font-semibold text-red-600 mt-0.5 shrink-0">Allergies:</span>
                {profile.allergies.map((a) => (
                  <Badge key={a} variant="destructive" className="text-xs">{a}</Badge>
                ))}
              </div>
            )}
            {profile.chronicConditions.length > 0 && (
              <div className="flex items-start gap-2 flex-wrap">
                <span className="text-xs font-semibold text-amber-600 mt-0.5 shrink-0">Chronic:</span>
                {profile.chronicConditions.map((c) => (
                  <Badge key={c} variant="warning" className="text-xs">{c}</Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
