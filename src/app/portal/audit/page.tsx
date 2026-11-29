import { PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { requireUser } from "@/server/auth";
import { all } from "@/server/db";

export default async function AuditPage() {
  const user = await requireUser({ roles: ["admin"] });
  const rows = all<{ id: number; ts: string; username: string | null; action: string; entity: string; entity_id: string; detail: string }>("SELECT * FROM audit_log ORDER BY id DESC LIMIT 300");
  return (
    <Shell user={user}>
      <PageTitle title="Audit log" />
      <Panel className="overflow-x-auto !p-0">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink/55"><tr><th className="p-4">Time (UTC)</th><th>User</th><th>Action</th><th>Item</th><th>Detail</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line"><td className="p-4 whitespace-nowrap text-ink/60">{r.ts}</td><td>{r.username ?? "-"}</td><td className="font-mono text-xs">{r.action}</td><td>{r.entity} {r.entity_id}</td><td className="text-ink/70">{r.detail}</td></tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </Shell>
  );
}
