import fs from "node:fs";
import path from "node:path";
import { site } from "@/lib/site";

/**
 * Shows the real logo if you have placed it in /public/images:
 *   logo.png        - for light backgrounds (header)
 *   logo-white.png  - for dark backgrounds (footer)
 * Otherwise a clean text wordmark is shown.
 */
export function Logo({ variant = "dark", className = "h-11" }: { variant?: "dark" | "light"; className?: string }) {
  const file = variant === "light" ? "logo-white.png" : "logo.png";
  const exists = fs.existsSync(path.join(process.cwd(), "public", "images", file));
  if (exists) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/images/${file}`} alt={site.name} className={`${className} w-auto`} />;
  }
  const textColor = variant === "light" ? "text-white" : "text-ink";
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${textColor}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-sm font-bold text-white">
        S
      </span>
      <span className="text-lg">Sky IT</span>
    </span>
  );
}
