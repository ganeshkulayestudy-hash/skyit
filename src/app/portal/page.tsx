import Link from "next/link";
import { InvoiceStatus, Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { all, get } from "@/server/db";
import { requireUser } from "@/server/auth";
import { fmtDate, fmtINR } from "@/server/invoices";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string; pw?: string }> }) {
  const user = await requireUser();
  const { denied, pw } = await searchParams;
  const n = (s: string) => get<{ c: number; t: number }>(`SELECT COUNT(*) c, COALESCE(SUM(total),0) t FROM invoices WHERE status = ?`, s) ?? { c: 0, t: 0 };
  const newEnq = get<{ c: number }>("SELECT COUNT(*) c FROM enquiries WHERE status = 'new'")?.c ?? 0;
  const draft = n("draft"), issued = n("issued"), paid = n("paid");
  const recent = all<{ id: number; number: string | null; status: string; total: number; issue_date: string; cname: string }>(
    `SELECT i.id, i.number, i.status, i.total, i.issue_date, c.name AS cname FROM invoices i JOIN customers c ON c.id = i.customer_id ORDER BY i.id DESC LIMIT 8`);
  const isAdmin = user.role === "admin" || user.role === "superadmin";
  const locked = isAdmin ? all<{ username: string }>("SELECT username FROM users WHERE locked_until > ?", Date.now()) : [];
  const noSuper = isAdmin && !get("SELECT 1 FROM users WHERE role = 'superadmin'");
  const cards = [
    { l: "New website enquiries", v: String(newEnq), s: "waiting for a reply" },
    { l: "Drafts", v: String(draft.c), s: "not yet issued" },
    { l: "Awaiting payment", v: fmtINR(issued.t), s: `${issued.c} invoice(s)` },
    { l: "Paid", v: fmtINR(paid.t), s: `${paid.c} invoice(s)` },
  ];
  return (
    <Shell user={user}>
      <PageTitle title={`Welcome, ${user.name}`}>
        {user.role !== "support" && <Link href="/portal/invoices/new" className="btn-primary">New invoice</Link>}
      </PageTitle>
      {denied && <Notice kind="error">You do not have permission to open that page.</Notice>}
      {pw && <Notice kind="ok">Password changed.</Notice>}
      {noSuper && <Notice kind="error">No Super Admin account exists yet. <Link href="/portal/users" className="font-semibold underline">Create one</Link> so you cannot be locked out.</Notice>}
      {locked.length > 0 && <Notice kind="error">Locked account(s): {locked.map((l) => l.username).join(", ")}. <Link href="/portal/users" className="font-semibold underline">Unlock</Link> if it was the real user.</Notice>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Panel key={c.l}><p className="text-sm text-ink/60">{c.l}</p><p className="mt-1 text-2xl font-semibold">{c.v}</p><p className="text-xs text-ink/50">{c.s}</p></Panel>
        ))}
      </div>
      <Panel className="mt-6">
        <h2 className="font-semibold">Recent invoices</h2>
        {recent.length === 0 ? <p className="mt-3 text-sm text-ink/60">No invoices yet.</p> : (
          <table className="mt-3 w-full text-sm">
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="py-2"><Link className="font-medium text-brand" href={`/portal/invoices/${r.id}`}>{r.number ?? `Draft #${r.id}`}</Link></td>
                  <td>{r.cname}</td><td className="text-ink/60">{fmtDate(r.issue_date)}</td>
                  <td><InvoiceStatus status={r.status} /></td><td className="text-right tabular-nums">{fmtINR(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </Shell>
  );
}
