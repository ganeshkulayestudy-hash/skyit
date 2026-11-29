import Link from "next/link";
import { InvoiceStatus, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { all } from "@/server/db";
import { requireUser } from "@/server/auth";
import { fmtDate, fmtINR } from "@/server/invoices";

const filters = ["all", "draft", "issued", "paid", "cancelled"];

export default async function Invoices({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const user = await requireUser();
  const s = (await searchParams).s ?? "all";
  const status = filters.includes(s) ? s : "all";
  const rows = all<{ id: number; number: string | null; status: string; total: number; issue_date: string; due_date: string; cname: string }>(
    `SELECT i.id, i.number, i.status, i.total, i.issue_date, i.due_date, c.name AS cname FROM invoices i JOIN customers c ON c.id = i.customer_id
     WHERE (? = 'all' OR i.status = ?) ORDER BY i.id DESC LIMIT 300`, status, status);
  return (
    <Shell user={user}>
      <PageTitle title="Invoices">{user.role !== "support" && <Link href="/portal/invoices/new" className="btn-primary">New invoice</Link>}</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link key={f} href={`/portal/invoices?s=${f}`} className={`rounded-full px-4 py-1.5 text-sm capitalize ${status === f ? "bg-ink text-white" : "bg-white ring-1 ring-line hover:ring-brand"}`}>{f}</Link>
        ))}
      </div>
      <Panel className="overflow-x-auto !p-0">
        <table className="w-full min-w-[650px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink/55"><tr><th className="p-4">Number</th><th>Customer</th><th>Date</th><th>Due</th><th>Status</th><th className="pr-4 text-right">Total</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-4"><Link href={`/portal/invoices/${r.id}`} className="font-medium text-brand">{r.number ?? `Draft #${r.id}`}</Link></td>
                <td>{r.cname}</td><td>{fmtDate(r.issue_date)}</td><td>{fmtDate(r.due_date)}</td><td><InvoiceStatus status={r.status} /></td>
                <td className="pr-4 text-right tabular-nums">{fmtINR(r.total)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-ink/60">No invoices.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </Shell>
  );
}
