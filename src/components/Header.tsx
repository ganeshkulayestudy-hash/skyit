import Link from "next/link";
import { nav, site } from "@/lib/site";
import { Logo } from "./Logo";
import { Icon } from "./Icon";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/70 bg-white/70 shadow-[0_10px_30px_-18px_rgba(30,40,90,.35)] backdrop-blur-xl">
      <div className="wrap flex h-16 items-center justify-between">
        <Link href="/" aria-label={`${site.name} - home`}>
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm font-medium text-ink/75 transition hover:text-brand">
              {n.label}
            </Link>
          ))}
          <Link href="/contact" className="btn-primary !py-2.5">
            Talk to Sales
          </Link>
        </nav>

        {/* Mobile menu - pure HTML, no JavaScript needed */}
        <details className="group relative md:hidden">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-line" aria-label="Menu">
            <Icon name="menu" />
          </summary>
          <div className="absolute right-0 mt-3 w-56 rounded-2xl border border-line bg-white p-2 shadow-xl">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="block rounded-lg px-4 py-3 text-sm font-medium hover:bg-mist">
                {n.label}
              </Link>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
