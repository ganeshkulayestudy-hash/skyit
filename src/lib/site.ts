export const site = {
  name: "Sky IT",
  tagline: "AI Office Automation for modern businesses",
  description:
    "Sky IT is a Mumbai-based company that builds secure, AI-powered office automation software - from HR and admin to helpdesk, inventory, CRM and intelligent assistants.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100",
  address: {
    line1: "Vashi",
    line2: "Navi Mumbai - 400703",
    line3: "Maharashtra, India",
  },
  sales: { label: "HR", person: "Vaibhav", phone: "+91 90823 46635", tel: "+919082346635", email: "sales@skyit.in" },
  support: { label: "Technical Support", person: "Ganesh", phone: "+91 91674 73805", tel: "+919167473805", email: "support@skyit.in" },
} as const;

export const nav = [
  { href: "/", label: "Home" },
  { href: "/solutions", label: "Solutions" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;
