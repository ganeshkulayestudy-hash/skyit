import "server-only";
import { all, get, getSettings } from "./db";
import type { DocInvoice } from "@/components/portal/InvoiceDocument";

/** The company details frozen onto an invoice when it is issued. */
export const companySnapshot = (s: Record<string, string>) => ({
  name: s.company_name, address: s.company_address, state: s.company_state, phone: s.company_phone, email: s.company_email, gstin: s.company_gstin,
  bank: s.bank_details, bank_account_name: s.bank_account_name, bank_account_no: s.bank_account_no, bank_ifsc: s.bank_ifsc,
  bank_swift: s.bank_swift, bank_name: s.bank_name, bank_branch: s.bank_branch, terms: s.terms,
});

export type InvRow = DocInvoice & { customer_id: number; customer_snapshot: string | null; company_snapshot: string | null; issued_at: string | null; paid_at: string | null; total: number };

/** Issued invoices use the frozen snapshot taken at issue time; drafts use live data. */
export function loadInvoice(id: number) {
  const inv = get<InvRow>("SELECT * FROM invoices WHERE id = ?", id);
  if (!inv) return null;
  const items = all<{ description: string; note: string; hsn_sac: string; qty: number; rate: number; gst_rate: number }>("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY position", id);
  const s = getSettings();
  const company = inv.company_snapshot ? JSON.parse(inv.company_snapshot) : companySnapshot(s);
  const customer = inv.customer_snapshot ? JSON.parse(inv.customer_snapshot) : get("SELECT * FROM customers WHERE id = ?", inv.customer_id)!;
  return { inv, items, company, customer };
}
