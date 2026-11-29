import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { closeDb, db, dbPath } from "./db";

const KEEP = 30; // newest automatic/manual backups to keep
const g = globalThis as unknown as { __skyBackupTimer?: boolean };

export const backupDir = () => {
  const d = path.join(path.dirname(dbPath()), "backups");
  fs.mkdirSync(d, { recursive: true });
  return d;
};
export const tmpDir = () => {
  const d = path.join(path.dirname(dbPath()), "tmp");
  fs.mkdirSync(d, { recursive: true });
  return d;
};

export const SAFE_NAME = /^portal-\d{8}-\d{6}(-[a-z-]+)?\.db$/;

const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);

/** Consistent snapshot of the live database (safe while the site is in use). */
export function createBackup(label: "manual" | "auto" | "pre-restore" = "manual"): string {
  const dir = backupDir();
  let name = `portal-${stamp()}-${label}.db`;
  let n = 1;
  while (fs.existsSync(path.join(dir, name))) name = `portal-${stamp()}-${label}${"-x".repeat(n++)}.db`;
  const file = path.join(dir, name);
  db().exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  fs.chmodSync(file, 0o600);
  prune();
  return name;
}

export type BackupInfo = { name: string; size: number; mtime: number; kind: string };

export function listBackups(): BackupInfo[] {
  const dir = backupDir();
  return fs.readdirSync(dir).filter((f) => SAFE_NAME.test(f)).map((f) => {
    const st = fs.statSync(path.join(dir, f));
    return { name: f, size: st.size, mtime: st.mtimeMs, kind: f.match(/-(manual|auto|pre-restore)/)?.[1] ?? "manual" };
  }).sort((a, b) => b.mtime - a.mtime);
}

function prune() {
  const all = listBackups();
  for (const f of all.filter((b) => b.kind !== "pre-restore").slice(KEEP)) fs.rmSync(path.join(backupDir(), f.name), { force: true });
  for (const f of all.filter((b) => b.kind === "pre-restore").slice(10)) fs.rmSync(path.join(backupDir(), f.name), { force: true });
}

/** Creates a daily backup while the server is running. Started from instrumentation.ts. */
export function startBackupScheduler() {
  if (g.__skyBackupTimer) return;
  g.__skyBackupTimer = true;
  const check = () => {
    try {
      const last = listBackups().find((b) => b.kind === "auto" || b.kind === "manual");
      if (!last || Date.now() - last.mtime > 24 * 3600 * 1000) createBackup("auto");
    } catch (e) {
      console.error("Automatic backup failed", e);
    }
  };
  setTimeout(check, 15_000).unref();
  setInterval(check, 3600_000).unref();
}

const REQUIRED = ["users", "customers", "invoices", "invoice_items", "settings", "counters"];

/** Throws a readable error if the file is not a usable portal backup. */
export function validateBackup(file: string) {
  let t: DatabaseSync | null = null;
  try {
    const head = fs.readFileSync(file).subarray(0, 16).toString("latin1");
    if (!head.startsWith("SQLite format 3")) throw new Error("This is not a portal backup file.");
    t = new DatabaseSync(file, { readOnly: true });
    const ic = (t.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check;
    if (ic !== "ok") throw new Error("The backup file is damaged.");
    const names = new Set((t.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((r) => r.name));
    for (const r of REQUIRED) if (!names.has(r)) throw new Error("This file is missing required data. It is not a portal backup.");
    const admins = (t.prepare("SELECT COUNT(*) AS c FROM users WHERE role IN ('admin','superadmin') AND active = 1").get() as { c: number }).c;
    if (admins < 1) throw new Error("The backup has no active Admin account, so you could not log in after restoring it.");
  } finally {
    t?.close();
  }
}

/** Replaces the live database with the given backup file. A safety copy of the current data is taken first. */
export function restoreFrom(file: string) {
  validateBackup(file);
  const safety = createBackup("pre-restore");
  const live = dbPath();
  closeDb();
  try {
    for (const ext of ["-wal", "-shm"]) fs.rmSync(live + ext, { force: true });
    fs.copyFileSync(file, live);
    db().exec("DELETE FROM sessions; DELETE FROM trusted_devices;"); // re-open (also upgrades older backups); nobody stays logged in
  } catch (e) {
    closeDb();
    for (const ext of ["-wal", "-shm"]) fs.rmSync(live + ext, { force: true });
    fs.copyFileSync(path.join(backupDir(), safety), live);
    db();
    throw e;
  }
  return safety;
}
