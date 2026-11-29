import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Icon } from "@/components/Icon";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Talk to Sky IT sales or technical support, or send us your requirement.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ interest?: string }> }) {
  const { interest } = await searchParams;
  const cards = [site.sales, site.support];
  return (
    <>
      <section className="hero-bg text-white">
        <div className="wrap py-16">
          <p className="eyebrow !text-brand-2">Contact</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Let&apos;s automate your office</h1>
          <p className="mt-4 max-w-xl text-white/75">Call us directly or send a message - we usually respond the same working day.</p>
        </div>
      </section>

      <section className="wrap grid gap-12 py-16 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-2">
          {cards.map((c) => (
            <div key={c.label} className="rounded-2xl border border-line p-6">
              <p className="text-sm text-ink/60">{c.label}</p>
              <p className="mt-1 text-lg font-semibold">{c.person}</p>
              <a href={`tel:${c.tel}`} className="mt-2 inline-flex items-center gap-2 font-medium text-brand">
                <Icon name="phone" className="h-4 w-4" /> {c.phone}
              </a>
              <br />
              <a href={`mailto:${c.email}`} className="mt-2 inline-flex items-center gap-2 font-medium text-brand">
                <Icon name="mail" className="h-4 w-4" /> {c.email}
              </a>
            </div>
          ))}
          <div className="rounded-2xl border border-line p-6">
            <p className="flex items-center gap-2 text-sm text-ink/60"><Icon name="pin" className="h-4 w-4" /> Visit us</p>
            <address className="mt-2 not-italic leading-relaxed">
              {site.name}<br />{site.address.line1}<br />{site.address.line2}<br />{site.address.line3}
            </address>
          </div>
        </div>
        <div className="lg:col-span-3">
          <div className="relative rounded-3xl border border-line p-6 shadow-sm sm:p-8">
            <h2 className="mb-6 text-xl font-semibold">Send us a message</h2>
            <ContactForm defaultInterest={interest} />
          </div>
        </div>
      </section>
    </>
  );
}
