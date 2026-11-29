"use client";

import { useActionState } from "react";
import { createUserAction, resetPasswordAction, type AdminState } from "@/server/actions-admin";

function Result({ s }: { s: AdminState }) {
  if (s.error) return <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{s.error}</p>;
  if (s.temp)
    return (
      <div role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-900">
        <p>{s.ok} Username: <strong>{s.username}</strong></p>
        <p className="mt-1">Temporary password (shown only once - share it securely):</p>
        <code className="mt-1 block select-all break-all rounded bg-white px-3 py-2 font-mono text-base">{s.temp}</code>
        <p className="mt-1 text-xs">They must change it at first login and set up two-factor codes.</p>
      </div>
    );
  return null;
}

export function CreateUserForm({ roles }: { roles: { value: string; label: string }[] }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(createUserAction, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-4">
      <label className="block text-sm font-medium">Full name<input name="name" required maxLength={80} className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">Username<input name="username" required pattern="[a-z0-9._\-]{3,32}" autoCapitalize="none" className="field mt-1.5" /></label>
      <label className="block text-sm font-medium">Role
        <select name="role" className="field mt-1.5" defaultValue="sales">
          {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </label>
      <div className="flex items-end"><button disabled={pending} className="btn-primary w-full disabled:opacity-60">{pending ? "Creating..." : "Create user"}</button></div>
      <div className="sm:col-span-4"><Result s={state} /></div>
    </form>
  );
}

export function ResetPasswordForm({ id }: { id: number }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(resetPasswordAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className="text-sm font-medium text-brand hover:underline">Reset password</button>
      <Result s={state} />
    </form>
  );
}
