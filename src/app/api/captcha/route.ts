import { NextResponse } from "next/server";
import { newCaptcha } from "@/server/captcha";
import { clientId, limited } from "@/server/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { ip, trusted } = await clientId();
  if (limited(`captcha-new:${ip}`, trusted ? 30 : 200, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const { token, svg } = newCaptcha();
  return NextResponse.json({ token, svg }, { headers: { "Cache-Control": "no-store" } });
}
