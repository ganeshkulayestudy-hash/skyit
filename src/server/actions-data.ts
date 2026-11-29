"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { all, audit, get, getSettings, run, tx } from "@/server/db";
import { requireUser } from "@/server/auth";
import { companySnapshot } from "@/server/invoice-data";
import { calendarYear, computeTotals, todayIST, toPaise, type ItemInput } from "@/server/invoices";

const WRITERS = ["admin", "sales"] as const;

// ---------------- customers ----------------
const customerSchema = z.object({
  name: z.string().trim().min(2).max(150),
  contact_person: z.string().trim().max(100),
  customer_ref: z.string().trim().max(40),
  email: z.string().trim().max(150),
  phone: z.string().trim().max(40).regex(/^[0-9+\-()\s]*$/),
  address: z.string().trim().max(400),
  state: z.string().trim().max(60),
  gstin: z.string().trim().toUpperCase().max(15).regex(/^([0-9A-Z]{15})?$/),
  notes: z.string().trim().max(500),
});

export async function saveCustomerAction(formData: FormData) {
  const user = await requireUser({ roles: [...WRITERS] });
  const id = Number(formData.get("id") || 0);
  const parsed = customerSchema.safeParse(Object.fromEntries(Object.keys(customerSchema.shape).map((k) => [k, String(formData.get(k) ?? "")])));
  if (!parsed.success) redirect(id ? `/portal/customers/${id}?err=invalid` : "/portal/customers/new?err=invalid");
  const d = parsed.data;
  if (id) {
    run("UPDATE customers SET name=?, contact_person=?, customer_ref=?, email=?, phone=?, address=?, state=?, gstin=?, notes=? WHERE id=?", d.name, d.contact_person, d.customer_ref, d.email, d.phone, d.address, d.state, d.gstin, d.notes, id);
    audit(user, "customer.updated", "customer", id);
    redirect(`/portal/customers/${id}?saved=1`);
  }
  const r = run("INSERT INTO customers (name,contact_person,customer_ref,email,phone,address,state,gstin,notes,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)", d.name, d.contact_person, d.customer_ref, d.email, d.phone, d.address, d.state, d.gstin, d.notes, user.id);
  audit(user, "customer.created", "customer", String(r.lastInsertRowid));
  redirect(`/portal/customers/${r.lastInsertRowid}?saved=1`);
}

// ---------------- invoices ----------------
const payloadSchema = z.object({
  id: z.number().int().optional(),
  customerId: z.number().int().positive(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(800),
  subject: z.string().trim().max(200),
  items: z.array(z.object({
    description: z.string().trim().min(1).max(300),
    note: z.string().trim().max(200),
    hsn: z.string().trim().max(10),
    qty: z.number().positive().max(1_000_000),
    rate: z.number().min(0).max(1_000_000_000), // rupees
    gstRate: z.number().min(0).max(28),
  })).min(1).max(50),
});

type CustomerRow = { id: number; name: string; email: string; phone: string; address: string; state: string; gstin: string };

function gstContext(customer: CustomerRow) {
  const s = getSettings();
  const gstEnabled = s.gst_enabled === "1";
  const intra = !customer.state || !s.company_state || customer.state === s.company_state;
  return { s, gstEnabled, intra };
}

export async function saveInvoiceAction(formData: FormData) {
  const user = await requireUser({ roles: [...WRITERS] });
  let payload: unknown;
  try { payload = JSON.parse(String(formData.get("payload") ?? "")); } catch { redirect("/portal/invoices/new?err=invalid"); }
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) redirect("/portal/invoices/new?err=invalid");
  const p = parsed.data;
  const customer = get<CustomerRow>("SELECT * FROM customers WHERE id = ?", p.customerId);
  if (!customer) redirect("/portal/invoices/new?err=customer");
  const { gstEnabled, intra } = gstContext(customer);
  const items: ItemInput[] = p.items.map((i) => ({ description: i.description, hsn: i.hsn, qty: i.qty, rate: toPaise(i.rate), gstRate: gstEnabled ? i.gstRate : 0, note: i.note }));
  const t = computeTotals(items, gstEnabled, intra);

  const invoiceId = tx(() => {
    let id = p.id ?? 0;
    if (id) {
      const cur = get<{ status: string }>("SELECT status FROM invoices WHERE id = ?", id);
      if (!cur || cur.status !== "draft") throw new Error("Only drafts can be edited");
      run(`UPDATE invoices SET customer_id=?, issue_date=?, due_date=?, notes=?, subject=?, gst_enabled=?, intra_state=?, subtotal=?, cgst=?, sgst=?, igst=?, total=? WHERE id=?`,
        p.customerId, p.issueDate, p.dueDate, p.notes, p.subject, gstEnabled ? 1 : 0, intra ? 1 : 0, t.subtotal, t.cgst, t.sgst, t.igst, t.total, id);
      run("DELETE FROM invoice_items WHERE invoice_id = ?", id);
    } else {
      const r = run(`INSERT INTO invoices (customer_id, issue_date, due_date, notes, subject, gst_enabled, intra_state, subtotal, cgst, sgst, igst, total, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        p.customerId, p.issueDate, p.dueDate, p.notes, p.subject, gstEnabled ? 1 : 0, intra ? 1 : 0, t.subtotal, t.cgst, t.sgst, t.igst, t.total, user.id);
      id = Number(r.lastInsertRowid);
    }
    items.forEach((it, i) => run("INSERT INTO invoice_items (invoice_id, position, description, note, hsn_sac, qty, rate, gst_rate) VALUES (?,?,?,?,?,?,?,?)", id, i, it.description, it.note ?? "", it.hsn, it.qty, it.rate, it.gstRate));
    return id;
  });
  audit(user, p.id ? "invoice.draft_updated" : "invoice.draft_created", "invoice", invoiceId);
  redirect(`/portal/invoices/${invoiceId}?saved=1`);
}

export async function issueInvoiceAction(formData: FormData) {
  const user = await requireUser({ roles: [...WRITERS] });
  const id = Number(formData.get("id"));
  let number = "";
  tx(() => {
    const inv = get<{ status: string; customer_id: number; due_date: string }>("SELECT status, customer_id, due_date FROM invoices WHERE id = ?", id);
    if (!inv || inv.status !== "draft") throw new Error("Not a draft");
    const customer = get<CustomerRow>("SELECT * FROM customers WHERE id = ?", inv.customer_id)!;
    const rows = all<{ description: string; note: string; hsn_sac: string; qty: number; rate: number; gst_rate: number }>("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY position", id);
    if (!rows.length) throw new Error("No items");
    const { s, gstEnabled, intra } = gstContext(customer);
    if (gstEnabled && !s.company_gstin) throw new Error("Company GSTIN missing");
    const items: ItemInput[] = rows.map((r) => ({ description: r.description, hsn: r.hsn_sac, qty: r.qty, rate: r.rate, gstRate: gstEnabled ? r.gst_rate : 0, note: r.note }));
    const t = computeTotals(items, gstEnabled, intra);
    const today = todayIST();
    const yr = calendarYear(today); // numbering restarts every calendar year: SKY/2026/001
    const last = get<{ last: number }>("SELECT last FROM counters WHERE fy = ?", yr)?.last ?? 0;
    const seq = last + 1;
    run("INSERT INTO counters (fy, last) VALUES (?, ?) ON CONFLICT(fy) DO UPDATE SET last = excluded.last", yr, seq);
    number = `${s.invoice_prefix || "INV"}/${yr}/${String(seq).padStart(3, "0")}`;
    const company = companySnapshot(s);
    run(`UPDATE invoices SET number=?, status='issued', issue_date=?, due_date=?, gst_enabled=?, intra_state=?, subtotal=?, cgst=?, sgst=?, igst=?, total=?, customer_snapshot=?, company_snapshot=?, issued_at=datetime('now') WHERE id=?`,
      number, today, inv.due_date < today ? today : inv.due_date, gstEnabled ? 1 : 0, intra ? 1 : 0, t.subtotal, t.cgst, t.sgst, t.igst, t.total, JSON.stringify(customer), JSON.stringify(company), id);
    run("DELETE FROM invoice_items WHERE invoice_id = ?", id);
    items.forEach((it, i) => run("INSERT INTO invoice_items (invoice_id, position, description, note, hsn_sac, qty, rate, gst_rate) VALUES (?,?,?,?,?,?,?,?)", id, i, it.description, it.note ?? "", it.hsn, it.qty, it.rate, it.gstRate));
  });
  audit(user, "invoice.issued", "invoice", id, number);
  redirect(`/portal/invoices/${id}?issued=1`);
}

export async function markPaidAction(formData: FormData) {
  const user = await requireUser({ roles: [...WRITERS] });
  const id = Number(formData.get("id"));
  const r = run("UPDATE invoices SET status='paid', paid_at=datetime('now') WHERE id=? AND status='issued'", id);
  if (r.changes) audit(user, "invoice.paid", "invoice", id);
  redirect(`/portal/invoices/${id}`);
}

export async function cancelInvoiceAction(formData: FormData) {
  const user = await requireUser({ roles: ["admin"] });
  const id = Number(formData.get("id"));
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  if (reason.length < 3) redirect(`/portal/invoices/${id}?err=reason`);
  const r = run("UPDATE invoices SET status='cancelled', cancel_reason=? WHERE id=? AND status IN ('issued','paid')", reason, id);
  if (r.changes) audit(user, "invoice.cancelled", "invoice", id, reason);
  redirect(`/portal/invoices/${id}`);
}

export async function deleteDraftAction(formData: FormData) {
  const user = await requireUser({ roles: [...WRITERS] });
  const id = Number(formData.get("id"));
  const r = run("DELETE FROM invoices WHERE id=? AND status='draft'", id);
  if (r.changes) audit(user, "invoice.draft_deleted", "invoice", id);
  redirect("/portal/invoices");
}

// ---------------- website enquiries ----------------
export async function setEnquiryStatusAction(formData: FormData) {
  const user = await requireUser({ roles: [...WRITERS] });
  const id = Number(formData.get("id"));
  const status = formData.get("status") === "done" ? "done" : "new";
  run("UPDATE enquiries SET status = ?, handled_by = ? WHERE id = ?", status, status === "done" ? user.username : null, id);
  audit(user, `enquiry.${status}`, "enquiry", id);
  redirect("/portal/enquiries");
}
