import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Staff Portal", template: "%s | Staff Portal" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
