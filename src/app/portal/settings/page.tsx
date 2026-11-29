import { Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { saveSettingsAction } from "@/server/actions-admin";
import { requireUser } from "@/server/auth";
import { get, getSettings } from "@/server/db";
import { calendarYear, STATES, todayIST } from "@/server/invoices";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; err?: string }> }) {
  const user = await requireUser({ roles: ["admin"] });
  const { saved, err } = await searchParams;
  const s = getSettings();
  const yr = calendarYear(todayIST());
  const last = get<{ last: number }>("SELECT last FROM counters WHERE fy = ?", yr)?.last ?? 0;
  const pad = (n: number) => String(n).padStart(3, "0");
  return (
    <Shell user={user}>
      <PageTitle title="Company & invoice settings" />
      {saved && <Notice kind="ok">Settings saved. Already-issued invoices keep the details they were issued with.</Notice>}
      {err && <Notice kind="error">{err === "gstin" ? "Enter your GSTIN before switching GST on." : err === "nextno" ? `The next invoice number must be ${last + 1} or higher (the last one used this year is ${last ? pad(last) : "none"}).` : "Please check the details."}</Notice>}
      <Panel>
        <form action={saveSettingsAction} className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Company name<input name="company_name" required defaultValue={s.company_name} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">Invoice number prefix<input name="invoice_prefix" required maxLength={8} defaultValue={s.invoice_prefix} className="field mt-1.5 uppercase" /></label>
          <label className="block text-sm font-medium sm:col-span-2">Address<textarea name="company_address" rows={3} defaultValue={s.company_address} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">State
            <select name="company_state" defaultValue={s.company_state} className="field mt-1.5">{STATES.map((x) => <option key={x}>{x}</option>)}</select>
          </label>
          <label className="block text-sm font-medium">Phone<input name="company_phone" defaultValue={s.company_phone} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">Email shown on invoices<input name="company_email" defaultValue={s.company_email} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">GSTIN (leave empty if not registered)<input name="company_gstin" maxLength={15} defaultValue={s.company_gstin} className="field mt-1.5 uppercase" /></label>
          <label className="block text-sm font-medium sm:col-span-2">GST on invoices
            <select name="gst_enabled" defaultValue={s.gst_enabled} className="field mt-1.5">
              <option value="0">Off - not registered under GST (invoices carry no tax)</option>
              <option value="1">On - registered (adds CGST/SGST or IGST and shows GSTIN)</option>
            </select>
          </label>
          <label className="block text-sm font-medium sm:col-span-2">Next invoice number for {yr}
            <input name="next_invoice_no" type="number" min={last + 1} placeholder={`Leave empty to continue automatically - next is ${s.invoice_prefix}/${yr}/${pad(last + 1)}`} className="field mt-1.5" />
            <span className="mt-1 block text-xs font-normal text-ink/60">Use this once if invoices were already issued outside this system (e.g. type 4 to continue after {s.invoice_prefix}/{yr}/003). It can only go forward.</span>
          </label>
          <p className="sm:col-span-2 -mb-2 mt-2 text-sm font-semibold">Bank details (printed on invoices)</p>
          <label className="block text-sm font-medium">Account name<input name="bank_account_name" defaultValue={s.bank_account_name} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">Account number<input name="bank_account_no" defaultValue={s.bank_account_no} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">IFSC code<input name="bank_ifsc" maxLength={15} defaultValue={s.bank_ifsc} className="field mt-1.5 uppercase" /></label>
          <label className="block text-sm font-medium">SWIFT code<input name="bank_swift" maxLength={15} defaultValue={s.bank_swift} className="field mt-1.5 uppercase" /></label>
          <label className="block text-sm font-medium">Bank name<input name="bank_name" defaultValue={s.bank_name} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium">Branch<input name="bank_branch" defaultValue={s.bank_branch} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium sm:col-span-2">Other payment details (optional, e.g. UPI)<textarea name="bank_details" rows={2} defaultValue={s.bank_details} className="field mt-1.5" /></label>
          <label className="block text-sm font-medium sm:col-span-2">Closing note (shown at the bottom of invoices)<textarea name="terms" rows={2} defaultValue={s.terms} className="field mt-1.5" /></label>
          <div className="sm:col-span-2"><button className="btn-primary">Save settings</button></div>
        </form>
      </Panel>
    </Shell>
  );
}
