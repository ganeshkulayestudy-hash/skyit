"use server";

import { lockClearPrefix } from "@/server/ratelimit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit, get, run } from "@/server/db";
import { hashPassword, tempPassword } from "@/server/crypto";
import { destroyUserSessions, requireUser, type Role } from "@/server/auth";
import { calendarYear, todayIST } from "@/server/invoices";

/** Super Admin manages everyone. Admin manages only Sales and Support accounts. */
const canManage = (actor: Role, target: string) => actor === "superadmin" || target === "sales" || target === "support";
const roleOf = (id: number) => get<{ role: string; username: string }>("SELECT role, username FROM users WHERE id = ?", id);

export type AdminState = { ok?: string; error?: string; temp?: string; username?: string };

const userSchema = z.object({
  username: z.string().regex(/^[a-z0-9._-]{3,32}$/, "Username: 3-32 letters, numbers, dot, dash or underscore"),
  name: z.string().trim().min(2).max(80),
  role: z.enum(["superadmin", "admin", "sales", "support"]),
});

export async function createUserAction(_: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireUser({ roles: ["admin"] });
  const parsed = userSchema.safeParse({
    username: String(formData.get("username") ?? "").trim().toLowerCase(),
    name: formData.get("name"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the details." };
  if (get("SELECT 1 FROM users WHERE username = ?", parsed.data.username)) return { error: "That username already exists." };
  const noSuper = !get("SELECT 1 FROM users WHERE role = 'superadmin'");
  const r = parsed.data.role;
  const allowed = admin.role === "superadmin" || r === "sales" || r === "support" || (r === "superadmin" && noSuper);
  if (!allowed) return { error: "Only a Super Admin can create Admin accounts." };
  const temp = tempPassword();
  run("INSERT INTO users (username, name, role, password_hash, must_change) VALUES (?,?,?,?,1)",
    parsed.data.username, parsed.data.name, parsed.data.role, await hashPassword(temp));
  audit(admin, "user.created", "user", parsed.data.username, parsed.data.role);
  revalidatePath("/portal/users");
  return { ok: "User created.", temp, username: parsed.data.username };
}

export async function resetPasswordAction(_: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireUser({ roles: ["admin"] });
  const id = Number(formData.get("id"));
  const u = roleOf(id);
  if (!u) return { error: "User not found." };
  if (!canManage(admin.role, u.role)) return { error: "Only a Super Admin can manage Admin accounts." };
  const temp = tempPassword();
  run("UPDATE users SET password_hash = ?, must_change = 1, failed_count = 0, locked_until = 0 WHERE id = ?", await hashPassword(temp), id);
  destroyUserSessions(id);
  audit(admin, "user.password_reset", "user", u.username);
  return { ok: "Password reset.", temp, username: u.username };
}

export async function toggleActiveAction(formData: FormData) {
  const admin = await requireUser({ roles: ["admin"] });
  const id = Number(formData.get("id"));
  if (id === admin.id) redirect("/portal/users?err=self");
  const u = get<{ username: string; active: number; role: string }>("SELECT username, active, role FROM users WHERE id = ?", id);
  if (!u) redirect("/portal/users");
  if (!canManage(admin.role, u.role)) redirect("/portal/users?err=perm");
  run("UPDATE users SET active = ? WHERE id = ?", u.active ? 0 : 1, id);
  if (u.active) destroyUserSessions(id);
  audit(admin, u.active ? "user.disabled" : "user.enabled", "user", u.username);
  revalidatePath("/portal/users");
}

export async function reset2faAction(formData: FormData) {
  const admin = await requireUser({ roles: ["admin"] });
  const id = Number(formData.get("id"));
  const u = roleOf(id);
  if (!u) redirect("/portal/users");
  if (!canManage(admin.role, u.role)) redirect("/portal/users?err=perm");
  run("UPDATE users SET totp_secret = NULL, totp_enabled = 0, totp_last_step = 0 WHERE id = ?", id);
  destroyUserSessions(id);
  audit(admin, "user.2fa_reset", "user", u.username);
  revalidatePath("/portal/users");
}

export async function unlockUserAction(formData: FormData) {
  const admin = await requireUser({ roles: ["admin"] });
  const id = Number(formData.get("id"));
  const u = roleOf(id);
  if (!u) redirect("/portal/users");
  if (!canManage(admin.role, u.role)) redirect("/portal/users?err=perm");
  run("UPDATE users SET failed_count = 0, locked_until = 0 WHERE id = ?", id);
  lockClearPrefix(`lockfail:${u.username}:`);
  audit(admin, "user.unlocked", "user", u.username);
  revalidatePath("/portal/users");
  revalidatePath("/portal");
}

const settingsSchema = z.object({
  company_name: z.string().trim().min(2).max(120),
  company_address: z.string().trim().max(400),
  company_state: z.string().trim().max(60),
  company_phone: z.string().trim().max(40),
  company_email: z.string().trim().max(120),
  company_gstin: z.string().trim().toUpperCase().max(15).regex(/^([0-9A-Z]{15})?$/, "GSTIN must be 15 characters"),
  gst_enabled: z.enum(["0", "1"]),
  invoice_prefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,8}$/),
  bank_details: z.string().trim().max(600),
  bank_account_name: z.string().trim().max(120),
  bank_account_no: z.string().trim().max(40),
  bank_ifsc: z.string().trim().toUpperCase().max(15),
  bank_swift: z.string().trim().toUpperCase().max(15),
  bank_name: z.string().trim().max(120),
  bank_branch: z.string().trim().max(120),
  terms: z.string().trim().max(800),
});

export async function saveSettingsAction(formData: FormData) {
  const admin = await requireUser({ roles: ["admin"] });
  const raw = Object.fromEntries(
    Object.keys(settingsSchema.shape).map((k) => [k, k === "gst_enabled" ? (formData.get(k) === "1" ? "1" : "0") : String(formData.get(k) ?? "")]),
  );
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) redirect("/portal/settings?err=invalid");
  if (parsed.data.gst_enabled === "1" && !parsed.data.company_gstin) redirect("/portal/settings?err=gstin");
  // Optional: set the next invoice number for this year (e.g. 4 -> SKY/2026/004). It can only move forward.
  const nextRaw = String(formData.get("next_invoice_no") ?? "").trim();
  if (nextRaw) {
    const n = Number(nextRaw);
    const yr = calendarYear(todayIST());
    const last = get<{ last: number }>("SELECT last FROM counters WHERE fy = ?", yr)?.last ?? 0;
    if (!Number.isInteger(n) || n < 1 || n > 99999 || n - 1 < last) redirect("/portal/settings?err=nextno");
    run("INSERT INTO counters (fy, last) VALUES (?, ?) ON CONFLICT(fy) DO UPDATE SET last = excluded.last", yr, n - 1);
    audit(admin, "settings.next_invoice_no", "settings", "", `${yr}: next is ${n}`);
  }
  for (const [k, v] of Object.entries(parsed.data)) run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", k, v);
  audit(admin, "settings.saved", "settings", "", `gst_enabled=${parsed.data.gst_enabled}`);
  redirect("/portal/settings?saved=1");
}
