"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { Loader2, AlertCircle, CheckCircle, Receipt, Printer } from "lucide-react";

interface LineItem { description: string; quantity: number; unitPrice: number; total: number; }

interface Bill {
  _id: string; appointmentId: string | null;
  lineItems: LineItem[]; subtotal: number; discount: number; tax: number;
  totalAmount: number; status: string;
  paymentMode: string | null; paymentRef: string | null; paidAt: string | null;
  createdAt: string;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING:         "bg-amber-100 text-amber-700",
  PAID:            "bg-green-100 text-green-700",
  PARTIALLY_PAID:  "bg-blue-100 text-blue-700",
};

function buildInvoiceHtml(bill: Bill, patientName: string): string {
  const rows = bill.lineItems
    .map((l) => `<tr><td>${l.description}</td><td style="text-align:center">${l.quantity}</td><td style="text-align:right">₹${l.unitPrice}</td><td style="text-align:right">₹${l.total}</td></tr>`)
    .join("");
  return `<!DOCTYPE html><html><head><title>Invoice</title>
<style>body{font-family:sans-serif;padding:32px;max-width:640px;margin:0 auto}
h2{margin:0 0 4px}p{margin:4px 0;font-size:14px}
table{width:100%;border-collapse:collapse;margin-top:12px}
th,td{border:1px solid #e5e7eb;padding:8px;font-size:13px}
th{background:#f9fafb;text-align:left}.total-row{font-weight:bold}
.status{display:inline-block;padding:2px 8px;border-radius:9999px;font-size:12px;
background:${bill.status==="PAID"?"#dcfce7":"#fef3c7"};color:${bill.status==="PAID"?"#166534":"#92400e"}}</style>
</head><body>
<h2>Hospital Invoice</h2>
<p>Patient: <strong>${patientName}</strong></p>
<p>Date: ${format(parseISO(bill.createdAt), "dd MMM yyyy")}</p>
<p>Status: <span class="status">${bill.status}</span></p>
${bill.paidAt ? `<p>Paid: ${format(parseISO(bill.paidAt), "dd MMM yyyy")} via ${bill.paymentMode ?? ""}${bill.paymentRef ? ` (Ref: ${bill.paymentRef})` : ""}</p>` : ""}
<table><thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot>
<tr><td colspan="3" style="text-align:right">Subtotal</td><td style="text-align:right">₹${bill.subtotal}</td></tr>
${bill.discount > 0 ? `<tr><td colspan="3" style="text-align:right">Discount</td><td style="text-align:right">-₹${bill.discount}</td></tr>` : ""}
${bill.tax > 0 ? `<tr><td colspan="3" style="text-align:right">Tax</td><td style="text-align:right">₹${bill.tax}</td></tr>` : ""}
<tr class="total-row"><td colspan="3" style="text-align:right">Total</td><td style="text-align:right">₹${bill.totalAmount}</td></tr>
</tfoot></table>
<p style="margin-top:24px;font-size:12px;color:#6b7280">Payment is accepted at the reception desk. Please bring this invoice.</p>
</body></html>`;
}

export default function BillsClient({ patientName }: { patientName: string }) {
  const [bills, setBills]     = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/patient/bills")
      .then((r) => r.ok ? r.json() : [])
      .then(setBills)
      .finally(() => setLoading(false));
  }, []);

  const unpaidTotal = bills
    .filter((b) => b.status === "PENDING")
    .reduce((s, b) => s + b.totalAmount, 0);

  function printInvoice(bill: Bill) {
    const html = buildInvoiceHtml(bill, patientName);
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="text-xl font-bold text-gray-900">My Bills</h1>

      {/* Outstanding alert */}
      {unpaidTotal > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold text-amber-800">Outstanding Balance: ₹{unpaidTotal.toLocaleString()}</p>
            <p className="text-sm text-amber-600 mt-0.5">Please visit the reception desk to complete payment. We accept Cash, Card, and UPI.</p>
          </div>
        </div>
      )}

      {bills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <CheckCircle className="w-10 h-10 text-green-400" />
          <p className="text-sm text-gray-400">No bills found — you're all clear!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bills.map((bill) => (
            <div
              key={bill._id}
              className={`bg-white border rounded-2xl overflow-hidden ${
                bill.status === "PENDING" ? "border-amber-200" : "border-gray-100"
              }`}
            >
              {/* Bill header */}
              <div className="px-5 py-4 flex items-center gap-3 border-b border-gray-50">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  bill.status === "PAID" ? "bg-green-100" : "bg-amber-100"
                }`}>
                  <Receipt className={`w-4 h-4 ${bill.status === "PAID" ? "text-green-600" : "text-amber-600"}`} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 text-sm">
                    Bill #{bill._id.slice(-6).toUpperCase()}
                  </p>
                  <p className="text-xs text-gray-400">{format(parseISO(bill.createdAt), "dd MMM yyyy")}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${STATUS_STYLE[bill.status] ?? "bg-gray-100 text-gray-500"}`}>
                    {bill.status.replace("_", " ")}
                  </span>
                  <button
                    onClick={() => printInvoice(bill)}
                    className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100"
                    title="Download / Print Invoice"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Line items */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-400 uppercase tracking-wide border-b border-gray-50">
                      <th className="text-left px-5 py-2">Description</th>
                      <th className="text-center px-4 py-2">Qty</th>
                      <th className="text-right px-4 py-2">Unit</th>
                      <th className="text-right px-5 py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {bill.lineItems.map((item, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-5 py-2.5 text-gray-900">{item.description}</td>
                        <td className="px-4 py-2.5 text-center text-gray-600">{item.quantity}</td>
                        <td className="px-4 py-2.5 text-right text-gray-600">₹{item.unitPrice}</td>
                        <td className="px-5 py-2.5 text-right font-medium text-gray-900">₹{item.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="px-5 py-3 border-t border-gray-50 space-y-1 bg-gray-50">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Subtotal</span><span>₹{bill.subtotal}</span>
                </div>
                {bill.discount > 0 && (
                  <div className="flex justify-between text-xs text-green-600">
                    <span>Discount</span><span>-₹{bill.discount}</span>
                  </div>
                )}
                {bill.tax > 0 && (
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Tax</span><span>₹{bill.tax}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-gray-900 pt-1 border-t border-gray-200">
                  <span>Total</span><span>₹{bill.totalAmount.toLocaleString()}</span>
                </div>
              </div>

              {/* Payment info */}
              {bill.status === "PAID" && bill.paidAt && (
                <div className="px-5 py-2.5 bg-green-50 border-t border-green-100 flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                  <p className="text-xs text-green-700">
                    Paid on {format(parseISO(bill.paidAt), "dd MMM yyyy")} via {bill.paymentMode}
                    {bill.paymentRef ? ` · Ref: ${bill.paymentRef}` : ""}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
