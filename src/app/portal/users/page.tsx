import { CreateUserForm, ResetPasswordForm } from "@/components/portal/UserForms";
import { Notice, PageTitle, Panel, Shell } from "@/components/portal/Shell";
import { reset2faAction, toggleActiveAction, unlockUserAction } from "@/server/actions-admin";
import { listUsers, requireUser } from "@/server/auth";

type U = { id: number; username: string; name: string; role: string; active: number; totp_enabled: number; locked_until: number };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const me = await requireUser({ roles: ["admin"] });
  const { err } = await searchParams;
  const users = listUsers() as unknown as U[];
  const noSuper = !users.some((u) => u.role === "superadmin");
  const roles = [
    ...(me.role === "superadmin" || noSuper ? [{ value: "superadmin", label: "Super Admin" }] : []),
    ...(me.role === "superadmin" ? [{ value: "admin", label: "Admin" }] : []),
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
  ];
  const canManage = (role: string) => me.role === "superadmin" || role === "sales" || role === "support";
  const label = (r: string) => (r === "superadmin" ? "Super Admin" : r);
  return (
    <Shell user={me}>
      <PageTitle title="Users" />
      {err && <Notice kind="error">{err === "perm" ? "Only a Super Admin can manage Admin and Super Admin accounts." : "You cannot disable your own account."}</Notice>}
      {noSuper && <Notice kind="error">There is no Super Admin yet. Create one below (role: Super Admin) as a second privileged account, so that you can never be locked out of the portal.</Notice>}
      <Panel className="mb-6"><h2 className="mb-4 font-semibold">Add a user</h2><CreateUserForm roles={roles} /></Panel>
      <Panel className="overflow-x-auto !p-0">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink/55"><tr><th className="p-4">Name</th><th>Username</th><th>Role</th><th>2FA</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line align-top">
                <td className="p-4 font-medium">{u.name}</td><td>{u.username}</td><td className="capitalize">{label(u.role)}</td>
                <td>{u.totp_enabled ? "On" : "Not set up"}</td>
                <td>{!u.active ? "Disabled" : u.locked_until > Date.now() ? "Locked" : "Active"}</td>
                <td className="space-y-1 py-4 pr-4">
                  {canManage(u.role) ? (<>
                    {u.locked_until > Date.now() && <form action={unlockUserAction}><input type="hidden" name="id" value={u.id} /><button className="text-sm font-semibold text-emerald-700 hover:underline">Unlock now</button></form>}
                    <ResetPasswordForm id={u.id} />
                    <form action={reset2faAction}><input type="hidden" name="id" value={u.id} /><button className="text-sm font-medium text-brand hover:underline">Reset 2FA</button></form>
                    {u.id !== me.id && <form action={toggleActiveAction}><input type="hidden" name="id" value={u.id} /><button className="text-sm font-medium text-red-600 hover:underline">{u.active ? "Disable" : "Enable"}</button></form>}
                  </>) : <span className="text-xs text-ink/50">Super Admin only</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </Shell>
  );
}
