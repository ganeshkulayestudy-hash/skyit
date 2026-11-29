import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/portal/InvoiceDocument";
import { PrintButton } from "@/components/portal/PrintButton";
import { requireUser } from "@/server/auth";
import { loadInvoice } from "@/server/invoice-data";

export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  const d = loadInvoice(id);
  if (!d) notFound();
  const base = d.inv.number ? d.inv.number.replace(/\//g, "-") : `DRAFT-Invoice-${id}`;
  const fileName = `${base}-${String(d.customer.name).replace(/[^A-Za-z0-9]+/g, "_").slice(0, 40)}`;
  return (
    <>
    <style>{"@page { size: A4; margin: 8mm; }"}</style>
    <div className="min-h-screen bg-mist p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[820px] items-center justify-between print:hidden">
        <Link href={`/portal/invoices/${id}`} className="text-sm text-brand">&larr; Back</Link>
        <div className="flex items-center gap-3"><span className="text-xs text-ink/60">In the print window choose &ldquo;Save as PDF&rdquo; as the printer</span><PrintButton fileName={fileName} label={d.inv.status === "draft" ? "Download draft (PDF)" : "Print / Save as PDF"} /></div>
      </div>
      <InvoiceDocument inv={d.inv} company={d.company} customer={d.customer} items={d.items} />
    </div>
    </>
  );
}
