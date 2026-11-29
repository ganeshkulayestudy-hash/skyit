import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Sky IT is a Mumbai-based company building AI-powered office automation software.",
};

const values = [
  { i: "shield", t: "Security first", d: "Access control, audit trails and backups are part of every application we ship." },
  { i: "people", t: "Built around people", d: "AI assists your team; it never replaces their judgement. Read-only by default where it matters." },
  { i: "bolt", t: "Practical over flashy", d: "We automate the real, repetitive tasks in an office - and measure success by hours saved." },
];

export default function AboutPage() {
  return (
    <>
      <section className="hero-bg text-white">
        <div className="wrap py-20">
          <p className="eyebrow !text-brand-2">About us</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            We turn everyday office work into automated, AI-assisted workflows.
          </h1>
        </div>
      </section>

      <section className="wrap grid gap-12 py-16 lg:grid-cols-2">
        <div className="space-y-5 leading-relaxed text-ink/80">
          <p>
            {site.name} is a Mumbai-based company providing Artificial Intelligence services to businesses. We
            specialise in <strong>AI Office Automation</strong>: practical software that removes manual effort from
            HR, administration, IT support, inventory, sales and communication.
          </p>
          <p>
            Our portfolio of in-house applications - from a unified AI inbox and helpdesk to HRMS, CRM and an AI
            virtual interviewer - is designed, built, deployed and supported by our own team. That means faster
            delivery, honest advice and software that fits the way Indian offices actually work.
          </p>
          <p>
            Whether you need one of our ready applications or a custom automation, we take it from idea to a
            working system and stay with you after go-live.
          </p>
          <Link href="/solutions" className="btn-primary">See our applications</Link>
        </div>
        <div className="rounded-3xl bg-mist p-8">
          <h2 className="flex items-center gap-2 font-semibold"><Icon name="pin" /> Our office</h2>
          <address className="mt-3 not-italic leading-relaxed text-ink/80">
            {site.name}<br />
            {site.address.line1}<br />
            {site.address.line2}<br />
            {site.address.line3}
          </address>
          <hr className="my-6 border-line" />
          <p className="text-sm text-ink/80">
            <strong>{site.sales.label}:</strong> {site.sales.person} -{" "}
            <a className="text-brand" href={`tel:${site.sales.tel}`}>{site.sales.phone}</a>
            {" "}&middot; <a className="text-brand" href={`mailto:${site.sales.email}`}>{site.sales.email}</a>
          </p>
          <p className="mt-2 text-sm text-ink/80">
            <strong>{site.support.label}:</strong> {site.support.person} -{" "}
            <a className="text-brand" href={`tel:${site.support.tel}`}>{site.support.phone}</a>
            {" "}&middot; <a className="text-brand" href={`mailto:${site.support.email}`}>{site.support.email}</a>
          </p>
        </div>
      </section>

      <section className="bg-mist py-16">
        <div className="wrap">
          <h2 className="h-section">What we believe</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {values.map((v) => (
              <div key={v.t} className="card">
                <span className="icon-tile h-12 w-12 rounded-2xl"><Icon name={v.i} className="h-6 w-6" /></span>
                <h3 className="mt-4 font-semibold">{v.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">{v.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
