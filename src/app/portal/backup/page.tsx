import { Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { createBackupAction, restoreBackupAction } from "@/server/actions-backup";
import { requireUser } from "@/server/auth";
import { listBackups } from "@/server/backup";

const errors: Record<string, string> = {
  confirm: 'Type the word RESTORE (in capitals) to confirm.',
  password: "Your password is not correct.",
  choose: "Choose a backup from the list, or upload a backup file.",
  big: "That file is too large (limit 100 MB).",
  rate: "Too many attempts. Please wait a few minutes.",
};

const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const when = (ms: number) => new Date(ms + 5.5 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 16) + " IST";

export default async function BackupPage({ searchParams }: { searchParams: Promise<{ made?: string; err?: string; m?: string }> }) {
  const user = await requireUser({ roles: ["admin"] });
  const { made, err, m } = await searchParams;
  const backups = listBackups();
  const isSuper = user.role === "superadmin";
  return (
    <Shell user={user}>
      <PageTitle title="Backup & restore">
        <form action={createBackupAction}><button className="btn-primary !py-2">Back up now</button></form>
      </PageTitle>
      {made && <Notice kind="ok">Backup created.</Notice>}
      {err && <Notice kind="error">{err === "invalid" ? `Restore failed - nothing was changed. ${m ?? ""}` : errors[err] ?? "Something went wrong."}</Notice>}

      <Panel className="mb-6">
        <h2 className="font-semibold">Saved backups</h2>
        <p className="mt-1 text-sm text-ink/65">A backup is made automatically every 24 hours while the server is running. The newest 30 are kept. Download copies and store them somewhere safe (another computer or drive).</p>
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-2">File</th><th>Type</th><th>Taken</th><th>Size</th><th /></tr></thead>
          <tbody>
            {backups.map((b) => (
              <tr key={b.name} className="border-t border-line">
                <td className="py-2 font-mono text-xs">{b.name}</td><td className="capitalize">{b.kind.replace("-", " ")}</td><td>{when(b.mtime)}</td><td>{kb(b.size)}</td>
                <td className="text-right"><a className="font-medium text-brand hover:underline" href={`/portal/backup/download?f=${encodeURIComponent(b.name)}`}>Download</a></td>
              </tr>
            ))}
            {backups.length === 0 && <tr><td colSpan={5} className="py-4 text-ink/60">No backups yet. Click &ldquo;Back up now&rdquo;.</td></tr>}
          </tbody>
        </table>
        <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Keep backup files private.</strong> They contain customer data, invoices and (encrypted) login details.
          To use a backup on another server you also need the key that protects two-factor secrets: the <code>APP_SECRET</code> value
          in <code>.env.local</code>, or the file <code>data/app.secret</code> if you never set one. Store that key separately and safely.
        </div>
      </Panel>

      <Panel>
        <h2 className="font-semibold">Restore a backup</h2>
        {!isSuper ? (
          <p className="mt-2 text-sm text-ink/65">Only a <strong>Super Admin</strong> can restore a backup, because it replaces all current data.</p>
        ) : (
          <form action={restoreBackupAction} encType="multipart/form-data" className="mt-3 grid gap-4 sm:grid-cols-2">
            <p className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              Restoring <strong>replaces everything</strong> (users, customers, invoices, settings) with the backup. A safety copy of the current data is saved first. Everyone will be logged out.
            </p>
            <label className="block text-sm font-medium">Restore from a saved backup
              <select name="existing" defaultValue="" className="field mt-1.5">
                <option value="">- choose -</option>
                {backups.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">...or upload a backup file (.db)
              <input type="file" name="file" accept=".db,application/octet-stream" className="field mt-1.5" />
            </label>
            <label className="block text-sm font-medium">Type RESTORE to confirm<input name="confirm" autoComplete="off" required className="field mt-1.5" /></label>
            <label className="block text-sm font-medium">Your password<input name="password" type="password" autoComplete="current-password" required className="field mt-1.5" /></label>
            <div className="sm:col-span-2"><button className="rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700">Restore backup</button></div>
          </form>
        )}
      </Panel>
    </Shell>
  );
}
