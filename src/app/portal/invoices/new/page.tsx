import Link from "next/link";
import { InvoiceForm } from "@/components/portal/InvoiceForm";
import { Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { all, getSettings } from "@/server/db";
import { requireUser } from "@/server/auth";
import { addDays, GST_RATES, todayIST } from "@/server/invoices";

export default async function NewInvoice({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const user = await requireUser({ roles: ["admin", "sales"] });
  const { err } = await searchParams;
  const customers = all<{ id: number; name: string; state: string }>("SELECT id, name, state FROM customers ORDER BY name");
  const s = getSettings();
  const today = todayIST();
  return (
    <Shell user={user}>
      <PageTitle title="New invoice" />
      {err && <Notice kind="error">Please check the invoice details and try again.</Notice>}
      {customers.length === 0 ? (
        <Panel><p>You need a customer first. <Link href="/portal/customers/new" className="font-medium text-brand">Add a customer</Link></p></Panel>
      ) : (
        <Panel>
          <InvoiceForm customers={customers} gstEnabled={s.gst_enabled === "1"} companyState={s.company_state} gstRates={GST_RATES}
            initial={{ customerId: customers[0].id, issueDate: today, dueDate: addDays(today, 15), notes: "", subject: "", items: [{ description: "", note: "", hsn: "", qty: "1", rate: "", gstRate: "18" }] }} />
        </Panel>
      )}
    </Shell>
  );
}
