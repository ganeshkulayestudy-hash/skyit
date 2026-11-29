"use client";

import { usePathname } from "next/navigation";

/** Hides the public header/footer inside the staff portal. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path.startsWith("/portal")) return null;
  return <>{children}</>;
}
