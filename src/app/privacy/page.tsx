import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy Policy", description: `How ${site.name} handles personal data.` };

export default function PrivacyPage() {
  return (
    <article className="wrap max-w-3xl py-16 leading-relaxed text-ink/85 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="text-4xl font-semibold tracking-tight text-ink">Privacy Policy</h1>
      <p className="text-sm text-ink/60">Draft for review - please have this checked by your legal advisor before going live.</p>

      <h2>What we collect</h2>
      <p>When you use the contact form we collect your name, email, phone number (optional), company (optional) and the message you write. We do not use advertising or tracking cookies on this website.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To respond to your enquiry about our services.</li>
        <li>To follow up on a demo or support request you asked for.</li>
      </ul>

      <h2>Storage and security</h2>
      <p>Enquiries are stored securely and accessed only by authorised {site.name} staff. We use encrypted connections (HTTPS) and limit who can view this data.</p>

      <h2>Sharing</h2>
      <p>We do not sell your personal data. We share it only with service providers needed to host and run this website, or where the law requires.</p>

      <h2>Your rights</h2>
      <p>Under India&apos;s Digital Personal Data Protection Act, 2023 you may ask us to access, correct or erase your personal data, or withdraw consent. Contact us using the details below.</p>

      <h2>Contact</h2>
      <p>
        {site.name}, {site.address.line1}, {site.address.line2}, {site.address.line3}.<br />
        {site.sales.label}: {site.sales.person}, {site.sales.phone}, {site.sales.email}<br />
        {site.support.label}: {site.support.person}, {site.support.phone}, {site.support.email}
      </p>
    </article>
  );
}
