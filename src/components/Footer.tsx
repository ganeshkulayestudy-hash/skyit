import Link from "next/link";
import { nav, site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="relative bg-night text-white/70">
      <div aria-hidden="true" className="h-px w-full bg-gradient-to-r from-transparent via-brand to-transparent opacity-70" />
      <div className="wrap grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo variant="light" className="h-14" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{site.description}</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacy" className="hover:text-white">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              {site.sales.label} - {site.sales.person}
              <br />
              <a className="text-white hover:underline" href={`tel:${site.sales.tel}`}>
                {site.sales.phone}
              </a>
            </li>
            <li>
              {site.address.line1}, {site.address.line2}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs">
        &copy; {new Date().getFullYear()} {site.name}. All rights reserved. &middot;{" "}
        <Link href="/portal" className="hover:text-white">Staff login</Link>
      </div>
    </footer>
  );
}
