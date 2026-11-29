import Link from "next/link";
import { PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { all } from "@/server/db";
import { requireUser } from "@/server/auth";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const rows = all<{ id: number; name: string; email: string; phone: string; state: string; gstin: string }>(
    "SELECT id, name, email, phone, state, gstin FROM customers WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? ORDER BY name LIMIT 300",
    `%${q}%`, `%${q}%`, `%${q}%`);
  return (
    <Shell user={user}>
      <PageTitle title="Customers">{user.role !== "support" && <Link href="/portal/customers/new" className="btn-primary">Add customer</Link>}</PageTitle>
      <form className="mb-4"><input name="q" defaultValue={q} placeholder="Search name, email or phone" className="field max-w-sm" /></form>
      <Panel className="overflow-x-auto !p-0">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink/55"><tr><th className="p-4">Name</th><th>Email</th><th>Phone</th><th>State</th><th>GSTIN</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="p-4"><Link href={`/portal/customers/${r.id}`} className="font-medium text-brand">{r.name}</Link></td>
                <td>{r.email}</td><td>{r.phone}</td><td>{r.state}</td><td className="font-mono text-xs">{r.gstin}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-ink/60">No customers found.</td></tr>}
          </tbody>
        </table>
      </Panel>
    </Shell>
  );
}
