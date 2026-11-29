"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, get, run, tx } from "@/server/db";
import { hashPassword, verifyPassword, decryptSecret, verifyTotp } from "@/server/crypto";
import {
  createSession, destroySession, destroyUserSessions, isTrustedDevice, promoteSession, rememberDevice,
  requirePending, requireUser, userCount,
} from "@/server/auth";
import { clientId, limited, lockClear, lockFail, lockState } from "@/server/ratelimit";

const MAX_FAILS = 3;                 // wrong passwords / codes from ONE place (IP) before that place is locked out
const ACCOUNT_MAX = 12;              // failures from many different places before the whole account is locked
const LOCK_MS = 15 * 60 * 1000;      // lock time
const WINDOW = 10 * 60 * 1000;

type UserRow = {
  id: number; username: string; name: string; password_hash: string; active: number; failed_count: number;
  locked_until: number; totp_secret: string | null; totp_enabled: number; totp_last_step: number;
};

/**
 * Lock-out is per (username + visitor IP): after 3 wrong attempts only THAT visitor is blocked for 15 minutes,
 * so a stranger guessing a username can no longer lock the real owner out. If failures keep coming from many
 * different IPs (a spread-out attack) the whole account locks after 12 and an Admin / the owner's trusted
 * device is needed. Needs TRUST_PROXY=true behind a proxy to see real visitor IPs.
 */
const lockKey = (username: string, ip: string) => `lockfail:${username}:${ip}`;

function registerFailure(u: UserRow, ip: string, why: string) {
  if (lockFail(lockKey(u.username, ip), MAX_FAILS, LOCK_MS)) {
    audit({ id: u.id, username: u.username }, "login.blocked_ip", "user", u.username, `${MAX_FAILS} failed attempts from ${ip}`);
  }
  const fails = u.failed_count + 1;
  if (fails >= ACCOUNT_MAX) {
    run("UPDATE users SET failed_count = 0, locked_until = ? WHERE id = ?", Date.now() + LOCK_MS, u.id);
    audit({ id: u.id, username: u.username }, "account.locked", "user", u.username, `after ${ACCOUNT_MAX} failed attempts from many places`);
  } else {
    run("UPDATE users SET failed_count = ? WHERE id = ?", fails, u.id);
  }
  audit({ id: u.id, username: u.username }, why);
}

export async function loginAction(formData: FormData) {
  const { ip, trusted } = await clientId();
  if (limited(`login:${ip}`, trusted ? 10 : 40, WINDOW)) redirect("/portal/login?err=rate");
  const username = String(formData.get("username") ?? "").trim().toLowerCase().slice(0, 64);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const u = get<UserRow>("SELECT * FROM users WHERE username = ?", username);

  // A locked account can still be used from a browser that fully logged in before (trusted device).
  // This stops a stranger from locking you out just by guessing your username.
  const device = u ? await isTrustedDevice(u.id) : false;
  const blocked = lockState(lockKey(username, ip)) > 0 || (u ? u.locked_until > Date.now() : false);
  if (blocked && !device) {
    await verifyPassword(password, u?.password_hash ?? null); // same timing
    redirect("/portal/login?err=locked");
  }
  const ok = await verifyPassword(password, u?.password_hash ?? null);
  if (!u || !ok || !u.active) {
    if (u && device) audit({ id: u.id, username: u.username }, "login.failed_trusted_device");
    else if (u) registerFailure(u, ip, "login.failed");
    else {
      lockFail(lockKey(username, ip), MAX_FAILS, LOCK_MS); // unknown names behave exactly like real ones
      audit(null, "login.unknown_user", "user", "", username);
    }
    redirect("/portal/login?err=bad");
  }
  if (!device) run("UPDATE users SET failed_count = 0 WHERE id = ?", u.id);
  lockClear(lockKey(username, ip));
  await createSession(u.id, "pending");
  redirect("/portal/2fa");
}

export async function twoFaAction(formData: FormData) {
  const sess = await requirePending();
  const { ip, trusted } = await clientId();
  if (limited(`2fa:${ip}`, trusted ? 15 : 60, WINDOW)) redirect("/portal/2fa?err=rate");
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  const u = get<UserRow>("SELECT * FROM users WHERE id = ?", sess.id)!;
  const device = await isTrustedDevice(u.id);
  if ((u.locked_until > Date.now() || lockState(lockKey(u.username, ip)) > 0) && !device) redirect("/portal/login?err=locked");
  if (!u.totp_secret) redirect("/portal/2fa");
  const step = verifyTotp(decryptSecret(u.totp_secret), code, u.totp_last_step);
  if (step === null) {
    if (device) audit({ id: u.id, username: u.username }, "2fa.failed_trusted_device");
    else registerFailure(u, ip, "2fa.failed");
    redirect("/portal/2fa?err=code");
  }
  // full success: clear failures (and any lock, since the real owner just proved who they are)
  run("UPDATE users SET totp_enabled = 1, totp_last_step = ?, failed_count = 0, locked_until = 0 WHERE id = ?", step, u.id);
  lockClear(lockKey(u.username, ip));
  audit({ id: u.id, username: u.username }, u.totp_enabled ? "login.ok" : "2fa.enrolled");
  await promoteSession();
  await rememberDevice(u.id);
  redirect("/portal");
}

export async function logoutAction() {
  await destroySession();
  redirect("/portal/login");
}

export async function changePasswordAction(formData: FormData) {
  const user = await requireUser({ allowMustChange: true });
  const cur = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const u = get<UserRow>("SELECT * FROM users WHERE id = ?", user.id)!;
  if (!(await verifyPassword(cur, u.password_hash))) redirect("/portal/change-password?err=current");
  if (next.length < 12 || next.length > 200) redirect("/portal/change-password?err=short");
  if (next !== confirm) redirect("/portal/change-password?err=match");
  if (next === cur) redirect("/portal/change-password?err=same");
  run("UPDATE users SET password_hash = ?, must_change = 0 WHERE id = ?", await hashPassword(next), user.id);
  audit(user, "password.changed");
  destroyUserSessions(user.id);
  await createSession(user.id, "active");
  await rememberDevice(user.id);
  redirect("/portal?pw=1");
}

const adminSchema = z.object({
  username: z.string().regex(/^[a-z0-9._-]{3,32}$/),
  name: z.string().trim().min(2).max(80),
  password: z.string().min(12).max(200),
});

export async function setupAdminAction(formData: FormData) {
  if (userCount() > 0) redirect("/portal/login");
  const expected = process.env.SETUP_TOKEN;
  const given = String(formData.get("token") ?? "");
  if (process.env.NODE_ENV === "production" ? !expected || given !== expected : expected && given !== expected) {
    redirect("/portal/setup?err=token");
  }
  const parsed = adminSchema.safeParse({
    username: String(formData.get("username") ?? "").trim().toLowerCase(),
    name: formData.get("name"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/portal/setup?err=invalid");
  if (formData.get("password") !== formData.get("confirm")) redirect("/portal/setup?err=match");
  const hash = await hashPassword(parsed.data.password);
  tx(() => {
    if (userCount() > 0) return;
    run("INSERT INTO users (username, name, role, password_hash, must_change) VALUES (?,?, 'admin', ?, 0)", parsed.data.username, parsed.data.name, hash);
  });
  audit({ id: 0, username: parsed.data.username }, "setup.admin_created");
  redirect("/portal/login?created=1");
}
