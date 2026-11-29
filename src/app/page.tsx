import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SolutionCard } from "@/components/SolutionCard";
import { DashboardPreview } from "@/components/DashboardPreview";
import { categories, solutions } from "@/lib/solutions";
import { site } from "@/lib/site";

const steps = [
  { t: "Understand", d: "We study how your office really works - mail, approvals, records, reports - and find the repetitive work worth automating." },
  { t: "Build", d: "We design and build the application around your process, with AI where it genuinely saves time." },
  { t: "Deploy", d: "Installed on your own network or in the cloud, with role-based logins and backups from day one." },
  { t: "Support", d: "Our technical support team stays with you after go-live - fixes, changes and new features." },
];

const pillars = [
  { i: "lock", t: "Secure by design", d: "Role-based access, audit logs, backup and restore are built into our applications, not added later." },
  { i: "server", t: "Your data, your choice", d: "Run on your own office network or in the cloud. AI can use local models so sensitive data stays inside." },
  { i: "spark", t: "AI that does real work", d: "Summaries, drafts, reports and interviews handled by AI - always with a person in control." },
  { i: "bolt", t: "Built in-house, built fast", d: "We build and run these applications ourselves, so we can adapt them to your office quickly." },
];

export default function Home() {
  const featured = solutions.filter((s) => s.featured).slice(0, 6);
  return (
    <>
      {/* HERO */}
      <section className="hero-bg relative overflow-hidden text-white">
        <div className="grid-lines absolute inset-0" aria-hidden="true" />
        <div className="wrap relative grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28">
          <div className="rise">
            <p className="glass inline-flex items-center gap-2 !rounded-full px-3 py-1 text-xs text-white/85">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-2" /> Mumbai-based AI services company
            </p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your office, <span className="grad-text">automated with AI.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              {site.name} builds secure, ready-to-use applications that take over the routine work of HR, admin, IT
              support, inventory, sales and communication - so your people can focus on the work that matters.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/solutions" className="btn-primary">
                Explore our applications <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-ghost">
                Talk to Sales
              </Link>
            </div>
          </div>
          <div className="rise rise-3 lg:pl-6">
            <div className="halo float"><DashboardPreview slug="home-hero" name="AI Office Automation" /></div>
          </div>
        </div>

        <div className="wrap relative pb-14">
          <dl className="rise rise-4 grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
            {[
              [String(solutions.length), "applications built"],
              [String(categories.length), "areas of the office covered"],
              ["Role-based", "access in every app"],
              ["India", "built in Mumbai, for Indian offices"],
            ].map(([v, l]) => (
              <div key={l} className="glass rounded-2xl px-5 py-4">
                <dt className="text-2xl font-semibold">{v}</dt>
                <dd className="mt-1 text-sm text-white/65">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* FEATURED SOLUTIONS */}
      <section className="py-20">
        <div className="wrap">
          <p className="eyebrow">Our applications</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h2 className="h-section max-w-2xl">Ready-made automation for every corner of your office</h2>
            <Link href="/solutions" className="btn-outline">
              See all {solutions.length} applications
            </Link>
          </div>
          <div className="reveal mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => (
              <SolutionCard key={s.slug} s={s} />
            ))}
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="hero-bg py-20 text-white">
        <div className="wrap">
          <p className="eyebrow !text-brand-2">Why Sky IT</p>
          <h2 className="h-section mt-3 max-w-2xl">Automation you can trust with your business data</h2>
          <div className="reveal mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((p) => (
              <div key={p.t} className="glass rounded-2xl p-6">
                <span className="icon-tile h-12 w-12 rounded-2xl">
                  <Icon name={p.i} className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-semibold">{p.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="bg-gradient-to-b from-white to-mist py-20">
        <div className="wrap">
          <p className="eyebrow">How we work</p>
          <h2 className="h-section mt-3 max-w-2xl">From idea to a working system</h2>
          <ol className="reveal mt-10 grid gap-6 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.t} className="card">
                <span className="grad-text text-3xl font-semibold">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="hero-bg py-20 text-white">
        <div className="wrap text-center">
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Ready to automate your office?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-white/75">
            Tell us what takes up your team&apos;s time. We will show you what can be automated.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="btn-primary">Request a demo</Link>
            <a href={`tel:${site.sales.tel}`} className="btn-ghost">
              Call {site.sales.person}: {site.sales.phone}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
