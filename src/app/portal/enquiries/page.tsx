import { PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { setEnquiryStatusAction } from "@/server/actions-data";
import { requireUser } from "@/server/auth";
import { all } from "@/server/db";

type E = { id: number; received_at: string; name: string; email: string; phone: string; company: string; interest: string; message: string; status: string; handled_by: string | null };

export default async function EnquiriesPage() {
  const user = await requireUser();
  const rows = all<E>("SELECT * FROM enquiries ORDER BY (status = 'new') DESC, id DESC LIMIT 200");
  const canAct = user.role !== "support";
  return (
    <Shell user={user}>
      <PageTitle title="Website enquiries" />
      {rows.length === 0 && <Panel><p className="text-sm text-ink/60">No enquiries yet. Messages sent from the website Contact page appear here.</p></Panel>}
      <div className="space-y-4">
        {rows.map((e) => (
          <Panel key={e.id} className={e.status === "new" ? "ring-2 ring-brand/30" : ""}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{e.name}{e.company && <span className="font-normal text-ink/60"> - {e.company}</span>}</p>
                <p className="text-sm text-ink/70">
                  <a className="text-brand" href={`mailto:${e.email}`}>{e.email}</a>
                  {e.phone && <> &middot; <a className="text-brand" href={`tel:${e.phone.replace(/[^+\d]/g, "")}`}>{e.phone}</a></>}
                </p>
                <p className="mt-1 text-xs text-ink/50">{e.received_at} UTC{e.interest && <> &middot; Interested in: {e.interest}</>}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${e.status === "new" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{e.status === "new" ? "New" : `Done${e.handled_by ? ` by ${e.handled_by}` : ""}`}</span>
                {canAct && (
                  <form action={setEnquiryStatusAction}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="status" value={e.status === "new" ? "done" : "new"} />
                    <button className="text-sm font-medium text-brand hover:underline">{e.status === "new" ? "Mark as done" : "Reopen"}</button>
                  </form>
                )}
              </div>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{e.message}</p>
          </Panel>
        ))}
      </div>
    </Shell>
  );
}
