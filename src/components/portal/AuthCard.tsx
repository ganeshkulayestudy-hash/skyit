import { Logo } from "@/components/Logo";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-mist px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-sm">
        <Logo className="h-10" />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink/65">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
