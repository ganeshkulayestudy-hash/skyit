import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { run } from "@/server/db";
import { clientId, limited } from "@/server/ratelimit";
import { checkCaptcha } from "@/server/captcha";
import { cleanText, countLinks } from "@/lib/clean";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  phone: z.string().trim().max(30).optional(), // checked below
  company: z.string().trim().max(120).optional(),
  interest: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(200).optional(), // honeypot
  captchaToken: z.string().max(200),
  captchaAnswer: z.string().max(20),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  // Same-origin check (blocks cross-site form posts)
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) {
    try {
      if (new URL(origin).host !== host) return fail("Forbidden", 403);
    } catch {
      return fail("Forbidden", 403);
    }
  }
  if (!req.headers.get("content-type")?.includes("application/json")) return fail("Unsupported request", 415);

  const { ip, trusted } = await clientId();
  if (limited(`contact:${ip}`, trusted ? 5 : 30, 10 * 60 * 1000)) return fail("Too many requests. Please try again later.", 429);

  const raw = await req.text();
  if (raw.length > 10_000) return fail("Request too large", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Invalid request", 400);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail("Please check your details and try again.", 400);
  const d = {
    ...parsed.data,
    name: cleanText(parsed.data.name),
    phone: parsed.data.phone ? cleanText(parsed.data.phone) : undefined,
    company: parsed.data.company ? cleanText(parsed.data.company) : undefined,
    interest: parsed.data.interest ? cleanText(parsed.data.interest) : undefined,
    message: cleanText(parsed.data.message),
  };
  if (d.phone) {
    const digits = d.phone.replace(/\D/g, "").length;
    if (!/^\+?[0-9\s\-()]+$/.test(d.phone) || digits < 8 || digits > 15) {
      return fail("Please enter a valid phone number - digits only (you may use + and spaces).", 400);
    }
  }
  if (d.name.length < 2 || d.message.length < 10) return fail("Please check your details and try again.", 400);
  if (countLinks(d.message) > 3) return fail("Please remove some links from your message (maximum 3).", 400);

  // Honeypot filled => pretend success, do nothing
  if (d.website) return NextResponse.json({ ok: true });

  if (!checkCaptcha(d.captchaToken, d.captchaAnswer)) {
    return fail("The security code was wrong or has expired. Please type the new code.", 400);
  }

  try {
    run("INSERT INTO enquiries (name, email, phone, company, interest, message) VALUES (?,?,?,?,?,?)",
      d.name, d.email, d.phone ?? "", d.company ?? "", d.interest ?? "", d.message);
  } catch (err) {
    console.error("Could not save enquiry", err);
    return fail("Sorry, we could not save your message. Please call us instead.", 500);
  }

  return NextResponse.json({ ok: true });
}
