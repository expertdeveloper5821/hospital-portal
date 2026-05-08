import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import Bill from "@/models/Bill";
import User from "@/models/User";
import Settings from "@/models/Settings";
import mongoose from "mongoose";
import { format } from "date-fns";
import PrintAutoTrigger from "@/components/print/PrintAutoTrigger";

export default async function BillPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) redirect("/404");

  await connectDB();

  const bill = await Bill.findById(id).lean();
  if (!bill) redirect("/404");

  const [patient, settings] = await Promise.all([
    User.findById(bill.patientId).select("name email phone").lean(),
    Settings.findOne().lean(),
  ]);

  const hosp = settings ?? {
    hospitalName: "City Hospital",
    tagline: "Caring for your health",
    address: "", phone: "", email: "", website: "", logo: null,
  };

  const statusColor = bill.status === "PAID" ? "#166534" : "#92400e";
  const statusBg    = bill.status === "PAID" ? "#dcfce7" : "#fef3c7";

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
            <h2 className="text-xl font-bold text-gray-900">INVOICE</h2>
            <p className="text-xs text-gray-500">Bill #{id.slice(-8).toUpperCase()}</p>
            <p className="text-xs text-gray-500">Date: {format(new Date(bill.createdAt), "dd MMM yyyy")}</p>
            <span style={{ background: statusBg, color: statusColor }} className="text-xs font-bold px-2 py-0.5 rounded-full mt-1 inline-block">
              {bill.status.replace("_", " ")}
            </span>
          </div>
        </div>

        {/* Patient Info */}
        <div className="mb-6 text-sm">
          <p className="font-bold text-gray-700 mb-1 text-xs uppercase tracking-wide">Billed To</p>
          <p className="font-semibold text-gray-900">{patient?.name ?? "—"}</p>
          {patient?.email && <p className="text-gray-600">{patient.email}</p>}
          {patient?.phone && <p className="text-gray-600">{patient.phone}</p>}
        </div>

        {/* Line Items */}
        <table className="w-full text-sm mb-4 border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="text-left px-3 py-2 text-gray-700 border border-gray-200">Description</th>
              <th className="text-center px-3 py-2 text-gray-700 border border-gray-200">Qty</th>
              <th className="text-right px-3 py-2 text-gray-700 border border-gray-200">Unit Price</th>
              <th className="text-right px-3 py-2 text-gray-700 border border-gray-200">Total</th>
            </tr>
          </thead>
          <tbody>
            {bill.lineItems.map((item, i) => (
              <tr key={i}>
                <td className="px-3 py-2 border border-gray-200 text-gray-900">{item.description}</td>
                <td className="px-3 py-2 border border-gray-200 text-center text-gray-700">{item.quantity}</td>
                <td className="px-3 py-2 border border-gray-200 text-right text-gray-700">₹{item.unitPrice.toLocaleString()}</td>
                <td className="px-3 py-2 border border-gray-200 text-right text-gray-900 font-medium">₹{item.total.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end mb-6">
          <div className="w-56 text-sm space-y-1">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span><span>₹{bill.subtotal.toLocaleString()}</span>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span><span>-₹{bill.discount.toLocaleString()}</span>
              </div>
            )}
            {bill.tax > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Tax</span><span>₹{bill.tax.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-gray-900 text-base border-t border-gray-300 pt-1 mt-1">
              <span>Total</span><span>₹{bill.totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Payment Info */}
        {bill.status === "PAID" && bill.paidAt && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm">
            <p className="font-bold text-green-800 mb-1">Payment Received</p>
            <p className="text-green-700">Date: {format(new Date(bill.paidAt), "dd MMM yyyy")}</p>
            <p className="text-green-700">Mode: {bill.paymentMode}</p>
            {bill.paymentRef && <p className="text-green-700">Reference: {bill.paymentRef}</p>}
          </div>
        )}

        {bill.status !== "PAID" && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm">
            <p className="text-amber-800 font-semibold">Payment pending. Please visit the reception desk.</p>
            <p className="text-amber-700 text-xs mt-0.5">We accept Cash, Card, and UPI.</p>
          </div>
        )}

        <p className="text-xs text-gray-400 text-center mt-8 border-t border-gray-200 pt-4">
          Thank you for choosing {hosp.hospitalName}. For queries, contact {hosp.phone || hosp.email || "the reception desk"}.
        </p>
      </div>
    </>
  );
}
