import { notFound, redirect } from "next/navigation";
import { InvoiceForm } from "@/components/portal/InvoiceForm";
import { PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { all, get, getSettings } from "@/server/db";
import { requireUser } from "@/server/auth";
import { GST_RATES } from "@/server/invoices";

export default async function EditInvoice({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser({ roles: ["admin", "sales"] });
  const id = Number((await params).id);
  const inv = get<{ id: number; status: string; customer_id: number; issue_date: string; due_date: string; notes: string; subject: string }>("SELECT * FROM invoices WHERE id = ?", id);
  if (!inv) notFound();
  if (inv.status !== "draft") redirect(`/portal/invoices/${id}`);
  const items = all<{ description: string; note: string; hsn_sac: string; qty: number; rate: number; gst_rate: number }>("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY position", id);
  const customers = all<{ id: number; name: string; state: string }>("SELECT id, name, state FROM customers ORDER BY name");
  const s = getSettings();
  return (
    <Shell user={user}>
      <PageTitle title={`Edit draft #${id}`} />
      <Panel>
        <InvoiceForm id={id} customers={customers} gstEnabled={s.gst_enabled === "1"} companyState={s.company_state} gstRates={GST_RATES}
          initial={{ customerId: inv.customer_id, issueDate: inv.issue_date, dueDate: inv.due_date, notes: inv.notes, subject: inv.subject,
            items: items.map((i) => ({ description: i.description, note: i.note, hsn: i.hsn_sac, qty: String(i.qty), rate: String(i.rate / 100), gstRate: String(i.gst_rate) })) }} />
      </Panel>
    </Shell>
  );
}
