import Link from "next/link";
import type { Solution } from "@/lib/solutions";
import { Icon } from "./Icon";
import { StatusBadge } from "./StatusBadge";

export function SolutionCard({ s }: { s: Solution }) {
  return (
    <Link href={`/solutions/${s.slug}`} className="card group flex h-full flex-col">
      <div className="flex items-start justify-between">
        <span className="icon-tile h-12 w-12 rounded-2xl">
          <Icon name={s.icon} className="h-6 w-6" />
        </span>
        <StatusBadge status={s.status} />
      </div>
      <h3 className="mt-5 text-lg font-semibold">{s.name}</h3>
      <p className="text-sm font-medium text-brand">{s.subtitle}</p>
      <p className="mt-3 flex-1 text-sm leading-relaxed text-ink/70">{s.summary}</p>
      <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-ink group-hover:text-brand">
        View details <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
