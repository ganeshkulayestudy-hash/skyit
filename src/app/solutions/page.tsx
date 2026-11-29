import type { Metadata } from "next";
import Link from "next/link";
import { SolutionCard } from "@/components/SolutionCard";
import { categories, solutions } from "@/lib/solutions";

export const metadata: Metadata = {
  title: "Solutions",
  description: "AI office automation applications by Sky IT - HR, admin, IT helpdesk, CRM, inventory and AI assistants.",
};

export default function SolutionsPage() {
  return (
    <>
      <section className="hero-bg text-white">
        <div className="wrap py-20">
          <p className="eyebrow !text-brand-2">Solutions</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            {solutions.length} applications. One mission: less manual work.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/75">
            Every application below is designed, built and supported by our team. Use them as they are, or let us
            tailor them to your office.
          </p>
          <nav aria-label="Categories" className="mt-8 flex flex-wrap gap-2">
            {categories.map((c) => (
              <a key={c} href={`#${c.replace(/\W+/g, "-").toLowerCase()}`} className="rounded-full border border-white/20 px-4 py-1.5 text-sm text-white/85 hover:bg-white/10">
                {c}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="wrap space-y-16 py-16">
        {categories.map((c) => {
          const list = solutions.filter((s) => s.category === c);
          if (!list.length) return null;
          return (
            <section key={c} id={c.replace(/\W+/g, "-").toLowerCase()} className="scroll-mt-24">
              <h2 className="text-2xl font-semibold tracking-tight">{c}</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <SolutionCard key={s.slug} s={s} />
                ))}
              </div>
            </section>
          );
        })}
        <div className="rounded-3xl bg-mist p-10 text-center">
          <h2 className="text-2xl font-semibold">Need something that is not on this list?</h2>
          <p className="mx-auto mt-2 max-w-xl text-ink/70">We build custom automation too. Tell us the problem and we will propose a solution.</p>
          <Link href="/contact" className="btn-primary mt-6">Discuss your requirement</Link>
        </div>
      </div>
    </>
  );
}
