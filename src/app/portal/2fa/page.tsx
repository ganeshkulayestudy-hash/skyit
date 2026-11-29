import { AuthCard } from "@/components/portal/AuthCard";
import { Notice } from "@/components/portal/Shell";
import { twoFaAction } from "@/server/actions-auth";
import { requirePending } from "@/server/auth";
import { ensureTotpSetup } from "@/server/totp-setup";

export default async function TwoFaPage({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const user = await requirePending();
  const { err } = await searchParams;
  const setup = user.totpEnabled ? null : await ensureTotpSetup(user.id, user.username);
  return (
    <AuthCard
      title={setup ? "Set up two-factor login" : "Enter your 6-digit code"}
      subtitle={setup ? "Required for every staff account." : "Open your authenticator app and enter the current code."}
    >
      {err && <Notice kind="error">{err === "rate" ? "Too many attempts. Please wait a few minutes." : "That code is not correct. Please try again."}</Notice>}
      {setup && (
        <div className="mb-6 space-y-3 text-sm">
          <ol className="list-decimal space-y-1 pl-5 text-ink/80">
            <li>Install an authenticator app (Google Authenticator, Microsoft Authenticator or Authy).</li>
            <li>Scan this QR code, or type the key below.</li>
            <li>Enter the 6-digit code it shows.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="QR code for your authenticator app" width={220} height={220} className="mx-auto rounded-lg border border-line" />
          <p className="text-center text-xs text-ink/60">Key: <code className="select-all font-mono">{setup.secret.match(/.{1,4}/g)?.join(" ")}</code></p>
        </div>
      )}
      <form action={twoFaAction} className="space-y-4">
        <label className="block text-sm font-medium">6-digit code
          <input name="code" inputMode="numeric" pattern="[0-9 ]{6,7}" autoComplete="one-time-code" required autoFocus className="field mt-1.5 text-center text-xl tracking-[0.4em]" />
        </label>
        <button className="btn-primary w-full">{setup ? "Confirm and sign in" : "Sign in"}</button>
      </form>
    </AuthCard>
  );
}
