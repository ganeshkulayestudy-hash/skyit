import Link from "next/link";
import type { SessionUser } from "@/server/auth";
import { logoutAction } from "@/server/actions-auth";
import { Logo } from "@/components/Logo";

const links = [
  { href: "/portal", label: "Dashboard", roles: ["superadmin", "admin", "sales", "support"] },
  { href: "/portal/invoices", label: "Invoices", roles: ["superadmin", "admin", "sales", "support"] },
  { href: "/portal/customers", label: "Customers", roles: ["superadmin", "admin", "sales", "support"] },
  { href: "/portal/enquiries", label: "Enquiries", roles: ["superadmin", "admin", "sales", "support"] },
  { href: "/portal/users", label: "Users", roles: ["superadmin", "admin"] },
  { href: "/portal/settings", label: "Settings", roles: ["superadmin", "admin"] },
  { href: "/portal/backup", label: "Backup", roles: ["superadmin", "admin"] },
  { href: "/portal/audit", label: "Audit log", roles: ["superadmin", "admin"] },
];

export function Shell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mist print:bg-white">
      <header className="border-b border-line bg-white print:hidden">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
          <Link href="/portal"><Logo className="h-9" /></Link>
          <nav aria-label="Portal" className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
            {links.filter((l) => l.roles.includes(user.role)).map((l) => (
              <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink/75 hover:bg-mist hover:text-brand">{l.label}</Link>
            ))}
          </nav>
          <form action={logoutAction} className="flex items-center gap-3 text-sm">
            <span className="text-ink/70">{user.name} <span className="rounded-full bg-mist px-2 py-0.5 text-xs ">{user.role === "superadmin" ? "Super Admin" : <span className="capitalize">{user.role}</span>}</span></span>
            <button className="btn-outline !px-4 !py-2">Log out</button>
          </form>
        </div>
      </header>
      <div className="wrap py-8 print:p-0">{children}</div>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-white p-6 ${className}`}>{children}</section>;
}

export function Notice({ kind = "info", children }: { kind?: "info" | "error" | "ok"; children: React.ReactNode }) {
  const c = kind === "error" ? "bg-red-50 text-red-700" : kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-blue-50 text-blue-800";
  return <p role={kind === "error" ? "alert" : "status"} className={`mb-4 rounded-xl px-4 py-3 text-sm ${c}`}>{children}</p>;
}

export function InvoiceStatus({ status }: { status: string }) {
  const c: Record<string, string> = {
    draft: "bg-slate-100 text-slate-700 ring-slate-200",
    issued: "bg-blue-50 text-blue-700 ring-blue-200",
    paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    cancelled: "bg-red-50 text-red-700 ring-red-200",
  };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${c[status] ?? c.draft}`}>{status}</span>;
}
