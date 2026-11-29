import { redirect } from "next/navigation";
import { AuthCard } from "@/components/portal/AuthCard";
import { Notice } from "@/components/portal/Shell";
import { setupAdminAction } from "@/server/actions-auth";
import { userCount } from "@/server/auth";

const errors: Record<string, string> = {
  token: "The setup key is not correct.",
  invalid: "Check the details. Username: 3-32 letters/numbers. Password: at least 12 characters.",
  match: "The passwords do not match.",
};

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  if (userCount() > 0) redirect("/portal/login");
  const { err } = await searchParams;
  const needToken = process.env.NODE_ENV === "production" || !!process.env.SETUP_TOKEN;
  return (
    <AuthCard title="First-time setup" subtitle="Create the first Admin account. This page disappears once an account exists.">
      {err && <Notice kind="error">{errors[err] ?? "Could not create the account."}</Notice>}
      <form action={setupAdminAction} className="space-y-4">
        {needToken && (
          <label className="block text-sm font-medium">Setup key (SETUP_TOKEN from .env.local)
            <input name="token" type="password" required className="field mt-1.5" />
          </label>
        )}
        <label className="block text-sm font-medium">Full name<input name="name" required maxLength={80} className="field mt-1.5" /></label>
        <label className="block text-sm font-medium">Username<input name="username" required pattern="[a-z0-9._\-]{3,32}" autoCapitalize="none" className="field mt-1.5" /></label>
        <label className="block text-sm font-medium">Password (12+ characters)<input name="password" type="password" required minLength={12} autoComplete="new-password" className="field mt-1.5" /></label>
        <label className="block text-sm font-medium">Confirm password<input name="confirm" type="password" required minLength={12} autoComplete="new-password" className="field mt-1.5" /></label>
        <button className="btn-primary w-full">Create Admin account</button>
      </form>
    </AuthCard>
  );
}
