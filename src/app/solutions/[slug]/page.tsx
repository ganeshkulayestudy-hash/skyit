import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardPreview } from "@/components/DashboardPreview";
import { Icon } from "@/components/Icon";
import { StatusBadge } from "@/components/StatusBadge";
import { getSolution, solutions } from "@/lib/solutions";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return solutions.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) return {};
  return { title: `${s.name} - ${s.subtitle}`, description: s.summary };
}

export default async function SolutionPage({ params }: Props) {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) notFound();
  const related = solutions.filter((x) => x.category === s.category && x.slug !== s.slug).slice(0, 3);

  return (
    <>
      <section className="hero-bg text-white">
        <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-2">
          <div>
            <Link href="/solutions" className="text-sm text-white/65 hover:text-white">&larr; All solutions</Link>
            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm text-brand-2">{s.category}</span>
              <StatusBadge status={s.status} />
            </div>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{s.name}</h1>
            <p className="mt-2 text-lg text-white/80">{s.subtitle}</p>
            <p className="mt-5 max-w-xl leading-relaxed text-white/70">{s.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/contact?interest=${encodeURIComponent(s.name)}`} className="btn-primary">Request a demo</Link>
              <a href={`tel:${site.sales.tel}`} className="btn-ghost">Call Sales</a>
            </div>
          </div>
          <DashboardPreview slug={s.slug} name={s.name} />
        </div>
      </section>

      <section className="wrap grid gap-12 py-16 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-semibold">Key features</h2>
          <ul className="mt-6 space-y-4">
            {s.features.map((f) => (
              <li key={f} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                  <Icon name="check" className="h-4 w-4" />
                </span>
                <span className="leading-relaxed text-ink/80">{f}</span>
              </li>
            ))}
          </ul>
        </div>
        <aside className="h-fit rounded-2xl border border-line bg-mist p-6">
          <h2 className="font-semibold">Built with</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {s.tech.map((t) => (
              <span key={t} className="rounded-full bg-white px-3 py-1 text-xs font-medium ring-1 ring-line">{t}</span>
            ))}
          </div>
          <h2 className="mt-6 font-semibold">Talk to us</h2>
          <p className="mt-2 text-sm text-ink/70">
            {site.sales.label}: {site.sales.person}
            <br />
            <a href={`tel:${site.sales.tel}`} className="font-medium text-brand">{site.sales.phone}</a>
            <br />
            <a href={`mailto:${site.sales.email}`} className="font-medium text-brand">{site.sales.email}</a>
          </p>
        </aside>
      </section>

      {related.length > 0 && (
        <section className="bg-mist py-16">
          <div className="wrap">
            <h2 className="text-2xl font-semibold">More in {s.category}</h2>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link key={r.slug} href={`/solutions/${r.slug}`} className="card">
                  <h3 className="font-semibold">{r.name}</h3>
                  <p className="mt-1 text-sm text-ink/70">{r.subtitle}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
