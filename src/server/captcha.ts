import "server-only";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { signToken } from "./crypto";
import { limited } from "./ratelimit";

/**
 * Self-hosted CAPTCHA (no Google / third-party scripts, so nothing leaks and the strict CSP stays as is).
 * A 6-digit code is drawn as wobbly stroke paths (never as text, so it cannot simply be read from the
 * page source). The answer is not stored: the token carries an HMAC of it, and every token works once.
 */
const TTL = 10 * 60 * 1000;

const GLYPHS: Record<string, number[][]> = {
  "0": [[0, 0], [4, 0], [4, 6], [0, 6], [0, 0]],
  "1": [[1, 1], [2, 0], [2, 6]],
  "2": [[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]],
  "3": [[0, 0], [4, 0], [2, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]],
  "4": [[3, 6], [3, 0], [0, 4], [4, 4]],
  "5": [[4, 0], [0, 0], [0, 3], [3, 3], [4, 4], [4, 5], [3, 6], [0, 6]],
  "6": [[4, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]],
  "7": [[0, 0], [4, 0], [1, 6]],
  "8": [[1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [1, 3], [0, 4], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [1, 3], [0, 2], [0, 1], [1, 0]],
  "9": [[0, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [4, 3]],
};
const COLORS = ["#1b2a6b", "#0b6b66", "#5b2a86", "#12306e", "#7a1d4a"];
const rnd = (a: number, b: number) => a + (randomInt(0, 10_000) / 10_000) * (b - a);
const pick = <T,>(a: T[]) => a[randomInt(0, a.length)];

function draw(code: string): string {
  const W = 224, H = 70;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  out += `<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#e6fbf8"/></linearGradient></defs><rect width="${W}" height="${H}" rx="10" fill="url(#b)"/>`;
  for (let i = 0; i < 3; i++) { // noise curves
    out += `<path d="M${rnd(0, 30)} ${rnd(8, 62)} Q ${rnd(60, 150)} ${rnd(-10, 80)} ${rnd(180, W)} ${rnd(8, 62)}" fill="none" stroke="${pick(COLORS)}" stroke-opacity=".3" stroke-width="${rnd(1, 1.8).toFixed(1)}"/>`;
  }
  [...code].forEach((ch, i) => {
    const pts = GLYPHS[ch].map(([x, y]) => `${(x * 6.2 + rnd(-1.3, 1.3)).toFixed(1)},${(y * 6.2 + rnd(-1.3, 1.3)).toFixed(1)}`).join(" ");
    const tx = 14 + i * 34 + rnd(-1.5, 1.5), ty = 14 + rnd(-4, 4);
    out += `<polyline points="${pts}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rnd(-14, 14).toFixed(1)} 12 18)" fill="none" stroke="${pick(COLORS)}" stroke-width="${rnd(2.6, 3.4).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  for (let i = 0; i < 25; i++) out += `<circle cx="${rnd(0, W).toFixed(0)}" cy="${rnd(0, H).toFixed(0)}" r="${rnd(.6, 1.4).toFixed(1)}" fill="${pick(COLORS)}" fill-opacity=".5"/>`;
  return out + "</svg>";
}

export function newCaptcha(): { token: string; svg: string } {
  const code = Array.from({ length: 6 }, () => String(randomInt(0, 10))).join("");
  const exp = Date.now() + TTL;
  const nonce = randomBytes(9).toString("base64url");
  const body = `${exp}.${nonce}`;
  return { token: `${body}.${signToken("captcha", `${body}.${code}`)}`, svg: draw(code) };
}

/** True only for a correct, unexpired, never-used code. A token is spent on the first try, right or wrong. */
export function checkCaptcha(token: unknown, answer: unknown): boolean {
  if (typeof token !== "string" || typeof answer !== "string" || token.length > 200) return false;
  const [exp, nonce, sig] = token.split(".");
  if (!exp || !nonce || !sig || !(Number(exp) > Date.now())) return false;
  if (limited(`captcha-used:${nonce}`, 1, TTL)) return false; // already used once
  const want = signToken("captcha", `${exp}.${nonce}.${answer.replace(/\s/g, "")}`);
  const a = Buffer.from(want), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
