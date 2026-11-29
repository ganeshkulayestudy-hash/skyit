import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { all, get, run } from "./db";
import { newToken, sha256 } from "./crypto";

export type Role = "superadmin" | "admin" | "sales" | "support";
export const isAdminRole = (r: Role) => r === "admin" || r === "superadmin";
export type SessionUser = { id: number; username: string; name: string; role: Role; mustChange: boolean; totpEnabled: boolean };
type Stage = "pending" | "active";

const COOKIE = "sky_session";
const PENDING_MS = 10 * 60 * 1000;      // time allowed to enter the 2FA code
const IDLE_MS = 8 * 60 * 60 * 1000;     // log out after 8h of inactivity
const ABSOLUTE_MS = 12 * 60 * 60 * 1000; // and never later than 12h after login
const secure = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");

export async function createSession(userId: number, stage: Stage) {
  const token = newToken();
  const now = Date.now();
  run("DELETE FROM sessions WHERE expires_at < ?", now);
  run("INSERT INTO sessions (id_hash, user_id, stage, created_at, expires_at, last_seen) VALUES (?,?,?,?,?,?)",
    sha256(token), userId, stage, now, now + (stage === "pending" ? PENDING_MS : ABSOLUTE_MS), now);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, secure, sameSite: "lax", path: "/portal",
    maxAge: Math.floor((stage === "pending" ? PENDING_MS : ABSOLUTE_MS) / 1000),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE id_hash = ?", sha256(token));
  jar.delete({ name: COOKIE, path: "/portal" });
}

export function destroyUserSessions(userId: number) {
  run("DELETE FROM sessions WHERE user_id = ?", userId);
  run("DELETE FROM trusted_devices WHERE user_id = ?", userId);
}

type SessRow = { id_hash: string; stage: Stage; expires_at: number; last_seen: number; created_at: number } & {
  uid: number; username: string; name: string; role: Role; must_change: number; totp_enabled: number; active: number;
};

export async function getSession(): Promise<{ user: SessionUser; stage: Stage } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = get<SessRow>(
    `SELECT s.id_hash, s.stage, s.expires_at, s.last_seen, s.created_at, u.id AS uid, u.username, u.name, u.role,
            u.must_change, u.totp_enabled, u.active
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id_hash = ?`, sha256(token));
  if (!s) return null;
  const now = Date.now();
  if (!s.active || s.expires_at < now || (s.stage === "active" && now - s.last_seen > IDLE_MS)) {
    run("DELETE FROM sessions WHERE id_hash = ?", s.id_hash);
    return null;
  }
  if (s.stage === "active" && now - s.last_seen > 60_000) run("UPDATE sessions SET last_seen = ? WHERE id_hash = ?", now, s.id_hash);
  return {
    stage: s.stage,
    user: { id: s.uid, username: s.username, name: s.name, role: s.role, mustChange: !!s.must_change, totpEnabled: !!s.totp_enabled },
  };
}

/** Use at the top of every protected page and server action. */
export async function requireUser(opts: { roles?: Role[]; allowMustChange?: boolean } = {}): Promise<SessionUser> {
  const s = await getSession();
  if (!s || s.stage !== "active") redirect("/portal/login");
  if (s.user.mustChange && !opts.allowMustChange) redirect("/portal/change-password");
  // a Super Admin can do everything an Admin can
  if (opts.roles && !opts.roles.includes(s.user.role) && !(s.user.role === "superadmin" && opts.roles.includes("admin"))) redirect("/portal?denied=1");
  return s.user;
}

export async function requirePending(): Promise<SessionUser> {
  const s = await getSession();
  if (!s || s.stage !== "pending") redirect("/portal/login");
  return s.user;
}

export async function promoteSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return;
  const old = get<{ user_id: number }>("SELECT user_id FROM sessions WHERE id_hash = ?", sha256(token));
  run("DELETE FROM sessions WHERE id_hash = ?", sha256(token));
  if (old) await createSession(old.user_id, "active"); // new token after 2FA (prevents session fixation)
}

export const userCount = () => (get<{ n: number }>("SELECT COUNT(*) AS n FROM users")?.n ?? 0);
export const listUsers = () => all("SELECT id, username, name, role, active, totp_enabled, must_change, locked_until, created_at FROM users ORDER BY id");

// ---- trusted devices: a browser that completed a full login (password + 2FA) in the last 30 days ----
const DEVICE_COOKIE = "sky_device";
const DEVICE_MS = 30 * 24 * 60 * 60 * 1000;

export async function rememberDevice(userId: number) {
  const token = newToken();
  run("DELETE FROM trusted_devices WHERE expires_at < ?", Date.now());
  run("INSERT INTO trusted_devices (hash, user_id, expires_at) VALUES (?,?,?)", sha256(token), userId, Date.now() + DEVICE_MS);
  (await cookies()).set(DEVICE_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/portal", maxAge: DEVICE_MS / 1000 });
}

export async function isTrustedDevice(userId: number): Promise<boolean> {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!token) return false;
  return !!get("SELECT 1 FROM trusted_devices WHERE hash = ? AND user_id = ? AND expires_at > ?", sha256(token), userId, Date.now());
}

export function forgetDevices(userId: number) {
  run("DELETE FROM trusted_devices WHERE user_id = ?", userId);
}
