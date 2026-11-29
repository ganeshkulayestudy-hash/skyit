"use client";

import { useMemo, useState } from "react";
import { saveInvoiceAction } from "@/server/actions-data";

type Cust = { id: number; name: string; state: string };
type Item = { description: string; note: string; hsn: string; qty: string; rate: string; gstRate: string };
type Props = {
  id?: number;
  customers: Cust[];
  gstEnabled: boolean;
  companyState: string;
  gstRates: number[];
  initial: { customerId: number; issueDate: string; dueDate: string; notes: string; subject: string; items: Item[] };
};

const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(n);

export function InvoiceForm({ id, customers, gstEnabled, companyState, gstRates, initial }: Props) {
  const [customerId, setCustomerId] = useState(initial.customerId || customers[0]?.id || 0);
  const [issueDate, setIssueDate] = useState(initial.issueDate);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [notes, setNotes] = useState(initial.notes);
  const [subject, setSubject] = useState(initial.subject);
  const [items, setItems] = useState<Item[]>(initial.items);

  const cust = customers.find((c) => c.id === Number(customerId));
  const intra = !cust?.state || !companyState || cust.state === companyState;

  const totals = useMemo(() => {
    let sub = 0, tax = 0;
    for (const it of items) {
      const taxable = (parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0);
      sub += taxable;
      if (gstEnabled) tax += (taxable * (parseFloat(it.gstRate) || 0)) / 100;
    }
    return { sub, tax, total: sub + tax };
  }, [items, gstEnabled]);

  const set = (i: number, k: keyof Item, v: string) => setItems((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const payload = JSON.stringify({
    id,
    customerId: Number(customerId),
    issueDate, dueDate, notes, subject,
    items: items.map((i) => ({ description: i.description, note: i.note, hsn: i.hsn, qty: parseFloat(i.qty) || 0, rate: parseFloat(i.rate) || 0, gstRate: parseFloat(i.gstRate) || 0 })),
  });

  return (
    <form action={saveInvoiceAction} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium sm:col-span-1">Customer *
          <select value={customerId} onChange={(e) => setCustomerId(Number(e.target.value))} required className="field mt-1.5">
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">Invoice date *
          <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} required className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">Due date *
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required className="field mt-1.5" />
        </label>
      </div>
      <label className="block text-sm font-medium">Invoice heading <span className="font-normal text-ink/55">(printed above the table, e.g. &ldquo;Application for Human Resource Management Modules&rdquo;)</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} className="field mt-1.5" />
      </label>
      <p className="text-xs text-ink/60">The invoice date is set to the day you issue it. The invoice number is given at that moment.</p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-ink/55">
              <th className="pb-2">Description *</th><th className="pb-2">HSN/SAC</th><th className="pb-2">Qty *</th>
              <th className="pb-2">Rate (₹) *</th>{gstEnabled && <th className="pb-2">GST %</th>}<th className="pb-2 text-right">Amount</th><th />
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => {
              const amt = (parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0);
              return (
                <tr key={i} className="align-top">
                  <td className="pr-2 pb-2">
                    <input value={it.description} onChange={(e) => set(i, "description", e.target.value)} required maxLength={300} className="field" />
                    <input value={it.note} onChange={(e) => set(i, "note", e.target.value)} maxLength={200} placeholder="Small note under this line (optional), e.g. period" className="field mt-1 !py-1.5 !text-xs" />
                  </td>
                  <td className="w-24 pr-2 pb-2"><input value={it.hsn} onChange={(e) => set(i, "hsn", e.target.value)} maxLength={10} className="field" /></td>
                  <td className="w-24 pr-2 pb-2"><input type="number" min="0.001" step="any" value={it.qty} onChange={(e) => set(i, "qty", e.target.value)} required className="field" /></td>
                  <td className="w-32 pr-2 pb-2"><input type="number" min="0" step="0.01" value={it.rate} onChange={(e) => set(i, "rate", e.target.value)} required className="field" /></td>
                  {gstEnabled && (
                    <td className="w-24 pr-2 pb-2">
                      <select value={it.gstRate} onChange={(e) => set(i, "gstRate", e.target.value)} className="field">
                        {gstRates.map((r) => <option key={r} value={r}>{r}%</option>)}
                      </select>
                    </td>
                  )}
                  <td className="w-32 py-3 text-right tabular-nums">{inr(amt)}</td>
                  <td className="w-10 py-2 text-right">
                    {items.length > 1 && <button type="button" onClick={() => setItems((a) => a.filter((_, j) => j !== i))} className="text-red-600" aria-label="Remove line">✕</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button type="button" onClick={() => setItems((a) => [...a, { description: "", note: "", hsn: "", qty: "1", rate: "", gstRate: "18" }])} className="btn-outline mt-2 !py-2">+ Add line</button>
      </div>

      <div className="ml-auto max-w-xs space-y-1 text-sm">
        <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{inr(totals.sub)}</span></div>
        {gstEnabled && (
          <div className="flex justify-between"><span>GST ({intra ? "CGST + SGST" : "IGST"})</span><span className="tabular-nums">{inr(totals.tax)}</span></div>
        )}
        <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><span>Total</span><span className="tabular-nums">{inr(totals.total)}</span></div>
        {!gstEnabled && <p className="pt-1 text-xs text-ink/60">GST is switched off in Settings (not registered).</p>}
      </div>

      <label className="block text-sm font-medium">Notes (shown on the invoice)
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={800} rows={3} className="field mt-1.5" />
      </label>
      <button className="btn-primary">{id ? "Save draft" : "Create draft"}</button>
    </form>
  );
}
