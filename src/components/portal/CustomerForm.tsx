import { saveCustomerAction } from "@/server/actions-data";
import { STATES } from "@/server/invoices";

type C = { id?: number; name?: string; contact_person?: string; customer_ref?: string; email?: string; phone?: string; address?: string; state?: string; gstin?: string; notes?: string };

export function CustomerForm({ c = {} }: { c?: C }) {
  return (
    <form action={saveCustomerAction} className="grid gap-4 sm:grid-cols-2">
      {c.id && <input type="hidden" name="id" value={c.id} />}
      <label className="block text-sm font-medium sm:col-span-2">Company / customer name * <span className="font-normal text-ink/55">(printed at the top-left of the invoice)</span><input name="name" required maxLength={150} defaultValue={c.name} className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">Contact person <span className="font-normal text-ink/55">(printed under &ldquo;Bill to&rdquo;)</span><input name="contact_person" maxLength={100} defaultValue={c.contact_person} className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">Customer ID No.<input name="customer_ref" maxLength={40} defaultValue={c.customer_ref} className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">Email<input name="email" type="email" maxLength={150} defaultValue={c.email} className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">Phone<input name="phone" maxLength={40} defaultValue={c.phone} pattern="[0-9+\-()\s]*" title="Digits only" className="field mt-1.5" /></label>
      <label className="block text-sm font-medium sm:col-span-2">Billing address<textarea name="address" rows={3} maxLength={400} defaultValue={c.address} className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">State
        <select name="state" defaultValue={c.state ?? ""} className="field mt-1.5"><option value="">-</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
      </label>
      <label className="block text-sm font-medium">Customer GSTIN (if any)<input name="gstin" maxLength={15} defaultValue={c.gstin} className="field mt-1.5 uppercase" /></label>
      <label className="block text-sm font-medium sm:col-span-2">Notes<textarea name="notes" rows={2} maxLength={500} defaultValue={c.notes} className="field mt-1.5" /></label>
      <div className="sm:col-span-2"><button className="btn-primary">Save customer</button></div>
    </form>
  );
}
