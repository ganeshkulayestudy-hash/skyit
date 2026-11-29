import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerForm } from "@/components/portal/CustomerForm";
import { InvoiceStatus, Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { all, get } from "@/server/db";
import { requireUser } from "@/server/auth";
import { fmtDate, fmtINR } from "@/server/invoices";

type C = { id: number; name: string; contact_person: string; customer_ref: string; email: string; phone: string; address: string; state: string; gstin: string; notes: string };

export default async function CustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { saved, err } = await searchParams;
  const c = get<C>("SELECT * FROM customers WHERE id = ?", Number(id));
  if (!c) notFound();
  const invoices = all<{ id: number; number: string | null; status: string; total: number; issue_date: string }>(
    "SELECT id, number, status, total, issue_date FROM invoices WHERE customer_id = ? ORDER BY id DESC", c.id);
  const canEdit = user.role !== "support";
  return (
    <Shell user={user}>
      <PageTitle title={c.name}>{canEdit && <Link href="/portal/invoices/new" className="btn-primary">New invoice</Link>}</PageTitle>
      {saved && <Notice kind="ok">Saved.</Notice>}
      {err && <Notice kind="error">Please check the details.</Notice>}
      <Panel>
        {canEdit ? <CustomerForm c={c} /> : (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {([["Contact person", c.contact_person], ["Customer ID No.", c.customer_ref], ["Email", c.email], ["Phone", c.phone], ["State", c.state], ["GSTIN", c.gstin], ["Address", c.address], ["Notes", c.notes]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-ink/55">{k}</dt><dd className="whitespace-pre-line">{v || "-"}</dd></div>
            ))}
          </dl>
        )}
      </Panel>
      <Panel className="mt-6">
        <h2 className="font-semibold">Invoices</h2>
        {invoices.length === 0 ? <p className="mt-2 text-sm text-ink/60">None yet.</p> : (
          <table className="mt-3 w-full text-sm"><tbody>
            {invoices.map((i) => (
              <tr key={i.id} className="border-t border-line">
                <td className="py-2"><Link href={`/portal/invoices/${i.id}`} className="font-medium text-brand">{i.number ?? `Draft #${i.id}`}</Link></td>
                <td className="text-ink/60">{fmtDate(i.issue_date)}</td><td><InvoiceStatus status={i.status} /></td><td className="text-right tabular-nums">{fmtINR(i.total)}</td>
              </tr>
            ))}
          </tbody></table>
        )}
      </Panel>
    </Shell>
  );
}
