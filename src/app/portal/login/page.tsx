import { redirect } from "next/navigation";
import { AuthCard } from "@/components/portal/AuthCard";
import { Notice } from "@/components/portal/Shell";
import { loginAction } from "@/server/actions-auth";
import { getSession, userCount } from "@/server/auth";

const errors: Record<string, string> = {
  bad: "Incorrect username or password.",
  locked: "Too many failed attempts (3) from this connection. Login is blocked here for 15 minutes. An Admin can unlock it sooner, or you can log in from a device you have used before or another network.",
  rate: "Too many attempts from your network. Please wait a few minutes.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ err?: string; created?: string; restored?: string }> }) {
  if (userCount() === 0) redirect("/portal/setup");
  const s = await getSession();
  if (s?.stage === "active") redirect("/portal");
  const { err, created, restored } = await searchParams;
  return (
    <AuthCard title="Staff login" subtitle="Sky IT internal portal">
      {err && <Notice kind="error">{errors[err] ?? "Could not sign in."}</Notice>}
      {created && <Notice kind="ok">Admin account created. Please sign in.</Notice>}
      {restored && <Notice kind="ok">Backup restored. Please sign in again.</Notice>}
      <form action={loginAction} className="space-y-4">
        <label className="block text-sm font-medium">Username
          <input name="username" required autoComplete="username" autoCapitalize="none" className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">Password
          <input name="password" type="password" required autoComplete="current-password" className="field mt-1.5" />
        </label>
        <button className="btn-primary w-full">Continue</button>
      </form>
      <p className="mt-6 text-xs text-ink/55">Authorised staff only. Activity on this system is logged.</p>
    </AuthCard>
  );
}
