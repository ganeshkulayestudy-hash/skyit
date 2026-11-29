"use server";

import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { audit, get } from "@/server/db";
import { requireUser } from "@/server/auth";
import { verifyPassword } from "@/server/crypto";
import { backupDir, createBackup, restoreFrom, SAFE_NAME, tmpDir } from "@/server/backup";
import { clientId, limited } from "@/server/ratelimit";

const MAX_UPLOAD = 100 * 1024 * 1024;

export async function createBackupAction() {
  const user = await requireUser({ roles: ["admin"] });
  const name = createBackup("manual");
  audit(user, "backup.created", "backup", name);
  redirect(`/portal/backup?made=1`);
}

export async function restoreBackupAction(formData: FormData) {
  const user = await requireUser({ roles: ["superadmin"] });
  const { ip } = await clientId();
  if (limited(`restore:${user.id}:${ip}`, 5, 10 * 60 * 1000)) redirect("/portal/backup?err=rate");

  if (String(formData.get("confirm") ?? "").trim() !== "RESTORE") redirect("/portal/backup?err=confirm");
  const row = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id)!;
  if (!(await verifyPassword(String(formData.get("password") ?? ""), row.password_hash))) redirect("/portal/backup?err=password");

  let source = "";
  let temp = "";
  const upload = formData.get("file");
  if (upload instanceof File && upload.size > 0) {
    if (upload.size > MAX_UPLOAD) redirect("/portal/backup?err=big");
    temp = path.join(tmpDir(), `upload-${randomBytes(8).toString("hex")}.db`);
    fs.writeFileSync(temp, Buffer.from(await upload.arrayBuffer()), { mode: 0o600 });
    source = temp;
  } else {
    const name = String(formData.get("existing") ?? "");
    if (!SAFE_NAME.test(name) || !fs.existsSync(path.join(backupDir(), name))) redirect("/portal/backup?err=choose");
    source = path.join(backupDir(), name);
  }

  let ok = false;
  let message = "failed";
  try {
    restoreFrom(source);
    ok = true;
  } catch (e) {
    message = e instanceof Error ? e.message : "failed";
  } finally {
    if (temp) fs.rmSync(temp, { force: true });
  }
  if (!ok) redirect(`/portal/backup?err=invalid&m=${encodeURIComponent(message.slice(0, 150))}`);
  audit({ id: 0, username: user.username }, "backup.restored", "backup", path.basename(source).startsWith("upload-") ? "uploaded file" : path.basename(source));
  redirect("/portal/login?restored=1");
}
