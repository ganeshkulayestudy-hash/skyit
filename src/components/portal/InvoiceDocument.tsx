import { Fragment } from "react";
import { Logo } from "@/components/Logo";
import { amountInWords, computeTotals, fmtDate, fmtINR } from "@/server/invoices";

export type DocInvoice = {
  id: number; number: string | null; status: string; issue_date: string; due_date: string; notes: string; subject?: string; paid_at?: string | null;
  gst_enabled: number; intra_state: number; cancel_reason: string;
};
type Party = { name: string; address?: string; state?: string; gstin?: string; email?: string; phone?: string; contact_person?: string; customer_ref?: string };
type Company = Party & {
  bank?: string; terms?: string; bank_account_name?: string; bank_account_no?: string; bank_ifsc?: string; bank_swift?: string; bank_name?: string; bank_branch?: string;
};
type Item = { description: string; note?: string; hsn_sac: string; qty: number; rate: number; gst_rate: number };

const NAVY = "text-[#14284b]";
const num = (paise: number) => new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100);

const STAMP: Record<string, { text: string; cls: string }> = {
  issued: { text: "UNPAID", cls: "border-[#d9a82a] bg-[#fff6dd] text-[#a15c00]" },
  paid: { text: "PAID", cls: "border-emerald-500 bg-emerald-50 text-emerald-700" },
  draft: { text: "DRAFT", cls: "border-slate-400 bg-slate-100 text-slate-600" },
  cancelled: { text: "CANCELLED", cls: "border-red-500 bg-red-50 text-red-700" },
};

export function InvoiceDocument({ inv, company, customer, items }: { inv: DocInvoice; company: Company; customer: Party; items: Item[] }) {
  const gst = !!inv.gst_enabled;
  const t = computeTotals(items.map((i) => ({ description: i.description, note: i.note, hsn: i.hsn_sac, qty: i.qty, rate: i.rate, gstRate: i.gst_rate })), gst, !!inv.intra_state);
  const stamp = STAMP[inv.status] ?? STAMP.draft;
  const watermark = inv.status === "draft" ? "DRAFT" : inv.status === "cancelled" ? "CANCELLED" : null;
  const showRate = gst || t.lines.some((l) => l.qty !== 1);
  const paymentStatus = inv.status === "paid" ? `Paid${inv.paid_at ? ` on ${fmtDate(inv.paid_at.slice(0, 10))}` : ""}` : inv.status === "issued" ? "Pending" : inv.status === "cancelled" ? "Cancelled" : "Draft";
  const totalLabel = inv.status === "paid" ? "Total Paid" : inv.status === "cancelled" ? "Total" : "Total Due";
  const shortAddress = (company.address ?? "").split("\n").map((l) => l.trim()).filter(Boolean).join(", ");
  const bank: [string, string | undefined][] = [
    ["Account Name", company.bank_account_name], ["Account Number", company.bank_account_no], ["IFSC Code", company.bank_ifsc],
    ["SWIFT Code", company.bank_swift], ["Bank Name", company.bank_name], ["Branch", company.bank_branch],
  ];
  const bankRows = bank.filter(([, v]) => v);
  const hasBillTo = !!(customer.contact_person || customer.phone || customer.customer_ref || customer.email || (gst && (customer.state || customer.gstin)));
  const rule = "border-b border-[#d9a82a]";

  return (
    <div style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }} className="relative mx-auto max-w-[820px] bg-white p-10 text-[13px] leading-relaxed print:text-[12px] print:leading-snug text-ink shadow-sm ring-1 ring-line print:max-w-none print:p-0 print:shadow-none print:ring-0">
      {watermark && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center text-8xl font-bold tracking-widest text-red-500/10 print:text-red-500/15">{watermark}</div>}

      {/* header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <Logo className="h-16 print:h-14" />
          {shortAddress && <p className="mt-2 text-[11.5px] italic text-ink/60">{shortAddress}</p>}
          {gst && company.gstin && <p className="text-[11.5px] text-ink/60">GSTIN: {company.gstin}</p>}
        </div>
        <div className="text-right">
          <h2 className={`text-[34px] font-bold leading-none tracking-wide ${NAVY}`}>{gst ? "TAX INVOICE" : "INVOICE"}</h2>
          <span className={`mt-4 inline-block border px-6 py-1 text-[12px] font-bold tracking-[0.35em] ${stamp.cls}`}>{stamp.text}</span>
        </div>
      </div>
      <div className={`mt-4 print:mt-2 ${rule}`} />

      {/* customer + invoice details */}
      <div className="mt-4 grid gap-6 sm:grid-cols-[1.25fr_1fr]">
        <div>
          <p className={`text-[15px] font-semibold ${NAVY}`}>{customer.name}</p>
          <p className="whitespace-pre-line text-ink/80">{customer.address}</p>
        </div>
        <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-3 text-[12.5px]">
          <dt className={`font-semibold ${NAVY}`}>Invoice No.</dt><dd>{inv.number ?? `Draft #${inv.id}`}</dd>
          <dt className={`font-semibold ${NAVY}`}>Invoice Date</dt><dd>{new Date(inv.issue_date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</dd>
          <dt className={`font-semibold ${NAVY}`}>Payment Status</dt><dd>{paymentStatus}</dd>
        </dl>
      </div>

      {hasBillTo && (
        <div className="mt-4 print:mt-2">
          <p className="text-[10.5px] uppercase tracking-wide text-ink/55">Bill to</p>
          {customer.contact_person && <p className={`text-[15px] font-semibold ${NAVY}`}>{customer.contact_person}</p>}
          {customer.phone && <p className="text-ink/70">{customer.phone}</p>}
          {customer.email && <p className="text-ink/70">{customer.email}</p>}
          {gst && customer.state && <p className="text-ink/70">State: {customer.state}</p>}
          {gst && customer.gstin && <p className="text-ink/70">GSTIN: {customer.gstin}</p>}
          {customer.customer_ref && <p className="text-ink/70">Customer ID No. {customer.customer_ref}</p>}
        </div>
      )}

      {inv.subject && (
        <div className={`mt-4 flex items-baseline gap-3 pb-1 ${rule}`}>
          <h3 className={`text-[15px] font-bold ${NAVY}`}>Services</h3>
          <span className="text-[12px] italic text-ink/60">– {inv.subject}</span>
        </div>
      )}

      {/* items */}
      <table className="mt-2 w-full border-collapse text-[12.5px] print:text-[11.5px]">
        <thead>
          <tr className="bg-[#14284b] text-left text-white">
            <th className="px-2.5 py-1 print:py-[2.5px] font-medium">Description</th>
            {gst && <th className="px-2.5 py-1 print:py-[2.5px] font-medium">HSN/SAC</th>}
            <th className="px-2.5 py-1 print:py-[2.5px] text-right font-medium">Qty</th>
            {showRate && <th className="px-2.5 py-1 print:py-[2.5px] text-right font-medium">Rate (₹)</th>}
            {gst && <th className="px-2.5 py-1 print:py-[2.5px] text-right font-medium">GST</th>}
            <th className="px-2.5 py-1 print:py-[2.5px] text-right font-medium">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          {t.lines.map((l, i) => (
            <tr key={i} className="border-b border-line align-top">
              <td className="px-2.5 py-1 print:py-[2.5px]">
                <span className="whitespace-pre-line">{i + 1}. {l.description}</span>
                {l.note && <span className="block text-[10.5px] italic text-ink/55">{l.note}</span>}
              </td>
              {gst && <td className="px-2.5 py-1 print:py-[2.5px]">{l.hsn}</td>}
              <td className="px-2.5 py-1 print:py-[2.5px] text-right tabular-nums">{l.qty}</td>
              {showRate && <td className="px-2.5 py-1 print:py-[2.5px] text-right tabular-nums">{num(l.rate)}</td>}
              {gst && <td className="px-2.5 py-1 print:py-[2.5px] text-right tabular-nums">{l.gstRate}%</td>}
              <td className="px-2.5 py-1 print:py-[2.5px] text-right tabular-nums">{num(l.taxable)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* totals */}
      <div className="ml-auto mt-3 w-full max-w-[380px] text-[13px]">
        <div className="flex justify-between px-2.5 py-1 text-ink/70"><span>Subtotal</span><span className="tabular-nums">{fmtINR(t.subtotal)}</span></div>
        {!gst ? (
          <div className="flex justify-between px-2.5 py-1 text-ink/70"><span>GST</span><span>Not Applicable (Unregistered)</span></div>
        ) : inv.intra_state ? (<>
          <div className="flex justify-between px-2.5 py-1 text-ink/70"><span>CGST</span><span className="tabular-nums">{fmtINR(t.cgst)}</span></div>
          <div className="flex justify-between px-2.5 py-1 text-ink/70"><span>SGST</span><span className="tabular-nums">{fmtINR(t.sgst)}</span></div>
        </>) : (
          <div className="flex justify-between px-2.5 py-1 text-ink/70"><span>IGST</span><span className="tabular-nums">{fmtINR(t.igst)}</span></div>
        )}
      </div>
      <div className="mt-1 flex items-center justify-end gap-10 bg-[#eef1f6] px-3 py-2 print:py-1.5">
        <span className={`text-[14px] font-bold ${NAVY}`}>{totalLabel}</span>
        <span className={`text-[18px] font-bold tabular-nums ${NAVY}`}>{fmtINR(t.total)}</span>
      </div>
      <p className="mt-2 text-[11.5px] italic text-ink/60">{amountInWords(t.total)}</p>
      {inv.status === "cancelled" && <p className="mt-3 text-sm font-semibold text-red-700">This invoice has been cancelled. Reason: {inv.cancel_reason}</p>}

      {/* bank details */}
      {(bankRows.length > 0 || company.bank) && (
        <div className="mt-5 break-inside-avoid print:mt-3">
          <h3 className={`pb-1 text-[15px] font-bold ${NAVY} ${rule}`}>Bank Details — {company.name}</h3>
          {bankRows.length > 0 && (
            <dl className="mt-2 grid grid-cols-[120px_1fr] gap-y-1 px-2.5 text-[12.5px] print:gap-y-0.5 print:text-[11.5px]">
              {bankRows.map(([k, v]) => (<Fragment key={k}><dt className={`font-semibold ${NAVY}`}>{k}</dt><dd>{v}</dd></Fragment>))}
            </dl>
          )}
          {company.bank && <p className="mt-2 whitespace-pre-line px-2.5 text-[12.5px]">{company.bank}</p>}
        </div>
      )}

      {/* notes */}
      <div className="mt-3 space-y-0.5 text-[11.5px] italic text-ink/60">
        {!gst && <p>Note: {company.name} is not registered under GST. This invoice is issued without GST.</p>}
        {inv.notes && <p className="whitespace-pre-line">{inv.notes}</p>}
        {company.terms && <p className="whitespace-pre-line">{company.terms}</p>}
      </div>
    </div>
  );
}
