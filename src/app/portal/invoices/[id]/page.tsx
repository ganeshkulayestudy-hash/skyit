import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/portal/InvoiceDocument";
import { InvoiceStatus, Notice, PageTitle, Shell } from "@/components/portal/Shell";
import { cancelInvoiceAction, deleteDraftAction, issueInvoiceAction, markPaidAction } from "@/server/actions-data";
import { requireUser } from "@/server/auth";
import { loadInvoice } from "@/server/invoice-data";

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; issued?: string; err?: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const { saved, issued, err } = await searchParams;
  const d = loadInvoice(id);
  if (!d) notFound();
  const { inv } = d;
  const writer = user.role !== "support";
  return (
    <Shell user={user}>
      <PageTitle title={inv.number ?? `Draft #${inv.id}`}>
        <InvoiceStatus status={inv.status} />
        <Link href={`/portal/invoices/${id}/print`} className={`${inv.status === "draft" ? "btn-outline" : "btn-primary"} !py-2`}>{inv.status === "draft" ? "Download draft (PDF)" : "Print / PDF"}</Link>
        {writer && inv.status === "draft" && <Link href={`/portal/invoices/${id}/edit`} className="btn-outline !py-2">Edit</Link>}
      </PageTitle>
      {saved && <Notice kind="ok">Saved.</Notice>}
      {issued && <Notice kind="ok">Invoice issued with number {inv.number}. It can no longer be edited.</Notice>}
      {err && <Notice kind="error">Please enter a reason (at least 3 characters).</Notice>}

      {writer && inv.status === "draft" && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4 text-sm">
          <form action={issueInvoiceAction}><input type="hidden" name="id" value={id} /><button className="btn-primary !py-2">Issue invoice</button></form>
          <span className="text-ink/60">Issuing assigns the next invoice number and locks the invoice.</span>
          <form action={deleteDraftAction} className="ml-auto"><input type="hidden" name="id" value={id} /><button className="text-red-600 hover:underline">Delete draft</button></form>
        </div>
      )}
      {writer && inv.status === "issued" && (
        <div className="mb-6 rounded-2xl border border-line bg-white p-4"><form action={markPaidAction}><input type="hidden" name="id" value={id} /><button className="btn-primary !py-2">Mark as paid</button></form></div>
      )}
      {(user.role === "admin" || user.role === "superadmin") && (inv.status === "issued" || inv.status === "paid") && (
        <form action={cancelInvoiceAction} className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4 text-sm">
          <input type="hidden" name="id" value={id} />
          <input name="reason" required minLength={3} maxLength={300} placeholder="Reason for cancelling" className="field max-w-sm" />
          <button className="rounded-full border border-red-300 px-5 py-2.5 font-semibold text-red-700 hover:bg-red-50">Cancel invoice</button>
          <span className="text-ink/60">The number stays on record; invoices are never deleted once issued.</span>
        </form>
      )}
      <InvoiceDocument inv={inv} company={d.company} customer={d.customer} items={d.items} />
    </Shell>
  );
}
