import fs from "node:fs";
import path from "node:path";

/**
 * Shows your real dashboard screenshot if you save it as
 *   public/screens/<slug>.png  (or .jpg / .webp)
 * Otherwise shows an illustrative placeholder dashboard.
 */
function findScreenshot(slug: string): string | null {
  for (const ext of ["png", "jpg", "jpeg", "webp"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", "screens", `${slug}.${ext}`))) return `/screens/${slug}.${ext}`;
  }
  return null;
}

function seeded(slug: string) {
  let h = 2166136261;
  for (const c of slug) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h ^= h >>> 13;
    return ((h >>> 0) % 1000) / 1000;
  };
}

export function DashboardPreview({ slug, name }: { slug: string; name: string }) {
  const shot = findScreenshot(slug);
  const frame = "gloss overflow-hidden rounded-2xl border border-white/20 bg-panel shadow-2xl shadow-black/50 ring-1 ring-white/10";
  const chrome = (
    <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
      <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
      <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
      <span className="ml-3 truncate text-xs text-white/50">{name} - dashboard</span>
    </div>
  );

  if (shot) {
    return (
      <div className={frame}>
        {chrome}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shot} alt={`${name} dashboard screenshot`} className="w-full" />
      </div>
    );
  }

  const r = seeded(slug);
  const bars = Array.from({ length: 12 }, () => 25 + Math.round(r() * 70));
  const kpis = Array.from({ length: 3 }, () => 20 + Math.round(r() * 80));
  return (
    <div className={frame} role="img" aria-label={`Illustrative ${name} dashboard`}>
      {chrome}
      <div className="grid grid-cols-[3.5rem_1fr] gap-4 p-4">
        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-8 rounded-lg ${i === 0 ? "bg-brand/70" : "bg-white/8"}`} />
          ))}
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {kpis.map((k, i) => (
              <div key={i} className="rounded-xl bg-white/6 p-3">
                <div className="h-2 w-10 rounded bg-white/25" />
                <div className="mt-3 h-4 w-14 rounded bg-white/70" />
                <div className="mt-2 h-1.5 rounded bg-white/10">
                  <div className="h-full rounded bg-brand-2" style={{ width: `${k}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="flex h-32 items-end gap-1.5 rounded-xl bg-white/6 p-3">
            {bars.map((b, i) => (
              <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-brand to-brand-2/80" style={{ height: `${b}%` }} />
            ))}
          </div>
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-brand-2" />
                <span className="h-2 flex-1 rounded bg-white/15" />
                <span className="h-2 w-12 rounded bg-white/10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
