import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import Prescription from "@/models/Prescription";
import User from "@/models/User";
import Patient from "@/models/Patient";
import Settings from "@/models/Settings";
import Department from "@/models/Department";
import Doctor from "@/models/Doctor";
import mongoose from "mongoose";
import { format } from "date-fns";
import { differenceInYears } from "date-fns";
import PrintAutoTrigger from "@/components/print/PrintAutoTrigger";

export default async function PrescriptionPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) redirect("/404");

  await connectDB();

  const rx = await Prescription.findById(id).lean();
  if (!rx) redirect("/404");

  const [doctor, doctorProfile, patient, patientProfile, settings] = await Promise.all([
    User.findById(rx.doctorId).select("name").lean(),
    Doctor.findOne({ userId: rx.doctorId }).populate("departmentId", "name").lean(),
    User.findById(rx.patientId).select("name email phone").lean(),
    Patient.findOne({ userId: rx.patientId }).select("dob gender bloodGroup allergies").lean(),
    Settings.findOne().lean(),
  ]);

  const age = patientProfile?.dob
    ? differenceInYears(new Date(), new Date(patientProfile.dob))
    : null;

  const deptName = doctorProfile
    ? (doctorProfile.departmentId as unknown as { name?: string })?.name ?? ""
    : "";

  const hosp = settings ?? {
    hospitalName: "City Hospital",
    tagline: "Caring for your health",
    address: "", phone: "", email: "", website: "", logo: null,
  };

  return (
    <>
      <PrintAutoTrigger />
      <style>{`
        @media print {
          body { margin: 0; }
          .no-print { display: none !important; }
        }
        body { font-family: Georgia, serif; }
      `}</style>

      <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700"
        >
          Print
        </button>
        <button
          onClick={() => window.close()}
          className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200"
        >
          Close
        </button>
      </div>

      <div className="max-w-2xl mx-auto p-8 print:p-6">
        {/* Hospital Header */}
        <div className="border-b-2 border-gray-800 pb-4 mb-6 flex items-start gap-4">
          {hosp.logo && (
            <img src={hosp.logo} alt="Logo" className="w-16 h-16 object-contain" />
          )}
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{hosp.hospitalName}</h1>
            {hosp.tagline && <p className="text-sm text-gray-500">{hosp.tagline}</p>}
            {hosp.address && <p className="text-xs text-gray-500">{hosp.address}</p>}
            <p className="text-xs text-gray-500">
              {[hosp.phone, hosp.email, hosp.website].filter(Boolean).join(" | ")}
            </p>
          </div>
          <div className="text-right text-sm text-gray-600">
            <p className="font-bold text-lg">Rx</p>
            <p className="text-xs">Date: {format(new Date(rx.createdAt), "dd MMM yyyy")}</p>
            <p className="text-xs">Rx #: {id.slice(-8).toUpperCase()}</p>
          </div>
        </div>

        {/* Patient + Doctor Info */}
        <div className="grid grid-cols-2 gap-6 mb-6 text-sm">
          <div>
            <p className="font-bold text-gray-700 mb-1 text-xs uppercase tracking-wide">Patient</p>
            <p className="font-semibold text-gray-900">{patient?.name ?? "—"}</p>
            {age !== null && <p className="text-gray-600">Age: {age} yrs | {patientProfile?.gender ?? ""}</p>}
            {patientProfile?.bloodGroup && <p className="text-gray-600">Blood Group: {patientProfile.bloodGroup}</p>}
            {patientProfile?.allergies?.length ? (
              <p className="text-red-600 text-xs mt-1">Allergies: {patientProfile.allergies.join(", ")}</p>
            ) : null}
          </div>
          <div className="text-right">
            <p className="font-bold text-gray-700 mb-1 text-xs uppercase tracking-wide">Physician</p>
            <p className="font-semibold text-gray-900">Dr. {doctor?.name ?? "—"}</p>
            <p className="text-gray-600">{deptName}</p>
            {(doctorProfile as unknown as { licenseNo?: string })?.licenseNo && (
              <p className="text-gray-500 text-xs">Lic: {(doctorProfile as unknown as { licenseNo?: string }).licenseNo}</p>
            )}
          </div>
        </div>

        {/* Diagnosis */}
        <div className="mb-6 p-3 bg-gray-50 rounded-lg text-sm">
          <span className="font-bold text-gray-700">Diagnosis: </span>
          <span className="text-gray-900">{rx.diagnosis}</span>
          {rx.icdCode && <span className="text-gray-500 ml-2">({rx.icdCode})</span>}
        </div>

        {/* Medicines */}
        <table className="w-full text-sm mb-6 border-collapse">
          <thead>
            <tr className="border-b-2 border-gray-300">
              <th className="text-left py-2 text-gray-700">#</th>
              <th className="text-left py-2 text-gray-700">Medicine</th>
              <th className="text-left py-2 text-gray-700">Dosage</th>
              <th className="text-left py-2 text-gray-700">Frequency</th>
              <th className="text-left py-2 text-gray-700">Duration</th>
            </tr>
          </thead>
          <tbody>
            {rx.medicines.map((m, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="py-2 text-gray-500">{i + 1}.</td>
                <td className="py-2 font-semibold text-gray-900">{m.name}</td>
                <td className="py-2 text-gray-700">{m.dosage}</td>
                <td className="py-2 text-gray-700">{m.frequency}</td>
                <td className="py-2 text-gray-700">{m.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Special Instructions */}
        {rx.specialInstructions && (
          <div className="mb-6 p-3 border border-gray-200 rounded-lg text-sm">
            <p className="font-bold text-gray-700 mb-1">Special Instructions</p>
            <p className="text-gray-700 whitespace-pre-line">{rx.specialInstructions}</p>
          </div>
        )}

        {/* Signature */}
        <div className="mt-12 flex justify-end">
          <div className="text-center">
            <div className="h-12 border-b border-gray-400 w-48 mb-1" />
            <p className="text-sm font-semibold text-gray-700">Dr. {doctor?.name ?? "—"}</p>
            <p className="text-xs text-gray-500">Signature &amp; Stamp</p>
          </div>
        </div>

        <p className="text-xs text-gray-400 text-center mt-8 border-t border-gray-200 pt-4">
          This prescription is valid for 30 days from the date of issue. Keep this prescription safe.
        </p>
      </div>
    </>
  );
}
