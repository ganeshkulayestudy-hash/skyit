import "server-only";
import {
  createCipheriv, createDecipheriv, createHash, createHmac, randomBytes,
  scrypt as scryptCb, timingSafeEqual,
} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const N = 32768, R = 8, P = 1;
const OPTS = { N, r: R, p: P, maxmem: 128 * 1024 * 1024 };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, OPTS);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

let dummy: Promise<string> | null = null;
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  // Always do the same work, even for unknown users, so response time does not reveal valid usernames.
  const hash = stored ?? (await (dummy ??= hashPassword("not-a-real-password")));
  const parts = hash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  const key = await scrypt(password, salt, expected.length, { N: +parts[1], r: +parts[2], p: +parts[3], maxmem: 128 * 1024 * 1024 });
  return stored !== null && timingSafeEqual(key, expected);
}

export const newToken = () => randomBytes(32).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const tempPassword = () => randomBytes(12).toString("base64url");

// ---- application secret (encrypts 2FA secrets). Use APP_SECRET env, otherwise a generated file in /data ----
let keyCache: Buffer | null = null;
function key(): Buffer {
  if (keyCache) return keyCache;
  let secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) {
    const dir = path.join(process.cwd(), "data");
    const file = path.join(dir, "app.secret");
    fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(file)) fs.writeFileSync(file, randomBytes(48).toString("base64url"), { mode: 0o600 });
    secret = fs.readFileSync(file, "utf8").trim();
  }
  keyCache = createHash("sha256").update(secret).digest();
  return keyCache;
}

/** Keyed signature (HMAC-SHA256) for short-lived tokens such as the contact-form CAPTCHA. */
export const signToken = (purpose: string, data: string) =>
  createHmac("sha256", key()).update(`${purpose}|${data}`).digest("base64url");

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}
export function decryptSecret(blob: string): string {
  const b = Buffer.from(blob, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}

// ---- TOTP (RFC 6238) - works with Google Authenticator, Microsoft Authenticator, Authy ----
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret(): string {
  const buf = randomBytes(20);
  let bits = "", out = "";
  for (const b of buf) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return out;
}
function b32decode(s: string): Buffer {
  let bits = "";
  for (const ch of s.replace(/=+$/, "")) bits += B32.indexOf(ch).toString(2).padStart(5, "0");
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
function totpAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", b32decode(secret)).update(msg).digest();
  const o = h[19] & 15;
  const code = (((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000;
  return code.toString().padStart(6, "0");
}
/** Returns the matched time-step (to block code re-use) or null. */
export function verifyTotp(secret: string, token: string, lastStep: number): number | null {
  if (!/^\d{6}$/.test(token)) return null;
  const now = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) {
    const step = now + d;
    if (step > lastStep && timingSafeEqual(Buffer.from(totpAt(secret, step)), Buffer.from(token))) return step;
  }
  return null;
}
