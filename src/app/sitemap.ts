import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { solutions } from "@/lib/solutions";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/solutions", "/about", "/contact", "/privacy"].map((p) => ({ url: `${site.url}${p}` }));
  return [...pages, ...solutions.map((s) => ({ url: `${site.url}/solutions/${s.slug}` }))];
}
