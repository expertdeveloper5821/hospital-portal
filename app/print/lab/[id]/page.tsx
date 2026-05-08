import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import LabTest from "@/models/LabTest";
import User from "@/models/User";
import Patient from "@/models/Patient";
import Settings from "@/models/Settings";
import mongoose from "mongoose";
import { format } from "date-fns";
import { differenceInYears } from "date-fns";
import PrintAutoTrigger from "@/components/print/PrintAutoTrigger";

export default async function LabPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) redirect("/404");

  await connectDB();

  const test = await LabTest.findById(id).lean();
  if (!test) redirect("/404");

  const [doctor, patient, patientProfile, settings] = await Promise.all([
    User.findById(test.doctorId).select("name").lean(),
    User.findById(test.patientId).select("name email phone").lean(),
    Patient.findOne({ userId: test.patientId }).select("dob gender bloodGroup").lean(),
    Settings.findOne().lean(),
  ]);

  const age = patientProfile?.dob
    ? differenceInYears(new Date(), new Date(patientProfile.dob))
    : null;

  const hosp = settings ?? {
    hospitalName: "City Hospital",
    tagline: "Caring for your health",
    address: "", phone: "", email: "", website: "", logo: null,
  };

  const FLAG_COLOR: Record<string, { bg: string; text: string }> = {
    NORMAL:   { bg: "#dcfce7", text: "#166534" },
    ABNORMAL: { bg: "#fef3c7", text: "#92400e" },
    CRITICAL: { bg: "#fee2e2", text: "#991b1b" },
  };
  const flagStyle = test.resultFlag ? FLAG_COLOR[test.resultFlag] ?? FLAG_COLOR.NORMAL : null;

  return (
    <>
      <PrintAutoTrigger />
      <style>{`
        @media print { body { margin: 0; } .no-print { display: none !important; } }
        body { font-family: Arial, sans-serif; }
      `}</style>

      <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
        <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700">Print</button>
        <button onClick={() => window.close()} className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200">Close</button>
      </div>

      <div className="max-w-2xl mx-auto p-8 print:p-6">
        {/* Header */}
        <div className="border-b-2 border-gray-800 pb-4 mb-6 flex items-start gap-4">
          {hosp.logo && <img src={hosp.logo} alt="Logo" className="w-16 h-16 object-contain" />}
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{hosp.hospitalName}</h1>
            {hosp.tagline && <p className="text-sm text-gray-500">{hosp.tagline}</p>}
            {hosp.address && <p className="text-xs text-gray-500">{hosp.address}</p>}
            <p className="text-xs text-gray-500">{[hosp.phone, hosp.email].filter(Boolean).join(" | ")}</p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-gray-900">LAB REPORT</h2>
            <p className="text-xs text-gray-500">Report #{id.slice(-8).toUpperCase()}</p>
            <p className="text-xs text-gray-500">Date: {format(new Date(test.updatedAt), "dd MMM yyyy")}</p>
          </div>
        </div>

        {/* Patient + Doctor + Test Info */}
        <div className="grid grid-cols-2 gap-6 mb-6 text-sm">
          <div>
            <p className="font-bold text-gray-700 mb-1 text-xs uppercase tracking-wide">Patient</p>
            <p className="font-semibold text-gray-900">{patient?.name ?? "—"}</p>
            {age !== null && <p className="text-gray-600">Age: {age} yrs | {patientProfile?.gender ?? ""}</p>}
            {patientProfile?.bloodGroup && <p className="text-gray-600">Blood Group: {patientProfile.bloodGroup}</p>}
            {patient?.phone && <p className="text-gray-600">Phone: {patient.phone}</p>}
          </div>
          <div>
            <p className="font-bold text-gray-700 mb-1 text-xs uppercase tracking-wide">Ordered By</p>
            <p className="font-semibold text-gray-900">Dr. {doctor?.name ?? "—"}</p>
          </div>
        </div>

        {/* Test Title + Priority + Flag */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-0.5">Test Name</p>
            <p className="text-lg font-bold text-gray-900">{test.testName}</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Priority: <span className={test.priority === "URGENT" ? "text-red-600 font-semibold" : "text-gray-700"}>{test.priority}</span>
            </p>
          </div>
          {flagStyle && test.resultFlag && (
            <span
              style={{ background: flagStyle.bg, color: flagStyle.text }}
              className="text-sm font-bold px-3 py-1.5 rounded-full"
            >
              {test.resultFlag}
            </span>
          )}
        </div>

        {/* Result Values Table */}
        {test.resultValues.length > 0 ? (
          <table className="w-full text-sm mb-6 border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="text-left px-3 py-2 border border-gray-200 text-gray-700">Parameter</th>
                <th className="text-center px-3 py-2 border border-gray-200 text-gray-700">Result</th>
                <th className="text-center px-3 py-2 border border-gray-200 text-gray-700">Unit</th>
                <th className="text-center px-3 py-2 border border-gray-200 text-gray-700">Reference Range</th>
              </tr>
            </thead>
            <tbody>
              {test.resultValues.map((rv, i) => (
                <tr key={i}>
                  <td className="px-3 py-2 border border-gray-200 text-gray-900 font-medium">{rv.parameter}</td>
                  <td className="px-3 py-2 border border-gray-200 text-center font-semibold text-gray-900">{rv.value}</td>
                  <td className="px-3 py-2 border border-gray-200 text-center text-gray-600">{rv.unit ?? "—"}</td>
                  <td className="px-3 py-2 border border-gray-200 text-center text-gray-600">{rv.referenceRange ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-gray-400 italic mb-6">No result values recorded.</p>
        )}

        {/* Notes */}
        {test.notes && (
          <div className="mb-6 p-3 border border-gray-200 rounded-lg text-sm">
            <p className="font-bold text-gray-700 mb-1">Notes / Comments</p>
            <p className="text-gray-700 whitespace-pre-line">{test.notes}</p>
          </div>
        )}

        {/* Pathologist Signature */}
        <div className="mt-12 flex justify-between items-end">
          <div>
            <p className="text-xs text-gray-400">Collected: {format(new Date(test.createdAt), "dd MMM yyyy")}</p>
            <p className="text-xs text-gray-400">Reported: {format(new Date(test.updatedAt), "dd MMM yyyy")}</p>
          </div>
          <div className="text-center">
            <div className="h-12 border-b border-gray-400 w-48 mb-1" />
            <p className="text-sm font-semibold text-gray-700">Pathologist / Lab Technician</p>
            <p className="text-xs text-gray-500">Signature &amp; Stamp</p>
          </div>
        </div>

        <p className="text-xs text-gray-400 text-center mt-8 border-t border-gray-200 pt-4">
          Results are valid only for the sample tested. Consult your physician for interpretation.
        </p>
      </div>
    </>
  );
}
