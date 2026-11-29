import { AuthCard } from "@/components/portal/AuthCard";
import { Notice } from "@/components/portal/Shell";
import { changePasswordAction } from "@/server/actions-auth";
import { requireUser } from "@/server/auth";

const errors: Record<string, string> = {
  current: "Your current password is not correct.",
  short: "The new password must be at least 12 characters.",
  match: "The two new passwords do not match.",
  same: "Choose a password different from the current one.",
};

export default async function ChangePasswordPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const user = await requireUser({ allowMustChange: true });
  const { err } = await searchParams;
  return (
    <AuthCard title="Change your password" subtitle={user.mustChange ? "You must choose a new password before continuing." : `Signed in as ${user.username}`}>
      {err && <Notice kind="error">{errors[err] ?? "Could not change the password."}</Notice>}
      <form action={changePasswordAction} className="space-y-4">
        <label className="block text-sm font-medium">Current password<input name="current" type="password" required autoComplete="current-password" className="field mt-1.5" /></label>
        <label className="block text-sm font-medium">New password (12+ characters)<input name="next" type="password" required minLength={12} autoComplete="new-password" className="field mt-1.5" /></label>
        <label className="block text-sm font-medium">Confirm new password<input name="confirm" type="password" required minLength={12} autoComplete="new-password" className="field mt-1.5" /></label>
        <button className="btn-primary w-full">Change password</button>
      </form>
    </AuthCard>
  );
}
