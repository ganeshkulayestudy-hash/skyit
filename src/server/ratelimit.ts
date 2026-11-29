import "server-only";
import { headers } from "next/headers";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { dbPath } from "./db";

/**
 * Rate limits and login locks are stored in their own small SQLite file (data/ratelimit.db), so they
 * survive a server restart. It is kept separate from portal.db on purpose: restoring a backup must not
 * bring back old counters, and backups do not need to contain them.
 */
const g = globalThis as unknown as { __skyRl?: DatabaseSync };

function rl(): DatabaseSync {
  if (g.__skyRl) return g.__skyRl;
  const file = path.join(path.dirname(dbPath()), "ratelimit.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const d = new DatabaseSync(file);
  d.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS buckets (key TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS locks (key TEXT PRIMARY KEY, fails INTEGER NOT NULL, locked_until INTEGER NOT NULL, touched INTEGER NOT NULL);`);
  g.__skyRl = d;
  return d;
}

let lastPrune = 0;
function prune(now: number) {
  if (now - lastPrune < 10 * 60 * 1000) return;
  lastPrune = now;
  const d = rl();
  d.prepare("DELETE FROM buckets WHERE reset < ?").run(now);
  d.prepare("DELETE FROM locks WHERE locked_until < ? AND touched < ?").run(now, now - 24 * 60 * 60 * 1000);
}

/** Returns true when the caller is over the limit (counter is stored on disk). */
export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  prune(now);
  const d = rl();
  const e = d.prepare("SELECT n, reset FROM buckets WHERE key = ?").get(key) as { n: number; reset: number } | undefined;
  if (!e || e.reset < now) {
    d.prepare("INSERT INTO buckets (key, n, reset) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET n = 1, reset = excluded.reset").run(key, now + windowMs);
    return false;
  }
  d.prepare("UPDATE buckets SET n = n + 1 WHERE key = ?").run(key);
  return e.n + 1 > max;
}

/** Until when this lock key is blocked (0 = not blocked). */
export function lockState(key: string): number {
  const e = rl().prepare("SELECT locked_until FROM locks WHERE key = ?").get(key) as { locked_until: number } | undefined;
  return e && e.locked_until > Date.now() ? e.locked_until : 0;
}

/** Records one failure. Returns true when this failure caused the key to become locked. */
export function lockFail(key: string, max: number, lockMs: number): boolean {
  const now = Date.now();
  const d = rl();
  const e = d.prepare("SELECT fails FROM locks WHERE key = ?").get(key) as { fails: number } | undefined;
  const fails = (e?.fails ?? 0) + 1;
  if (fails >= max) {
    d.prepare("INSERT INTO locks (key, fails, locked_until, touched) VALUES (?,0,?,?) ON CONFLICT(key) DO UPDATE SET fails = 0, locked_until = excluded.locked_until, touched = excluded.touched").run(key, now + lockMs, now);
    return true;
  }
  d.prepare("INSERT INTO locks (key, fails, locked_until, touched) VALUES (?,?,0,?) ON CONFLICT(key) DO UPDATE SET fails = excluded.fails, touched = excluded.touched").run(key, fails, now);
  return false;
}

export const lockClear = (key: string) => void rl().prepare("DELETE FROM locks WHERE key = ?").run(key);
export const lockClearPrefix = (prefix: string) =>
  void rl().prepare("DELETE FROM locks WHERE substr(key, 1, ?) = ?").run(prefix.length, prefix);

/**
 * The visitor's IP. Headers like X-Forwarded-For can be faked by anyone, so they are only trusted when you
 * set TRUST_PROXY=true (i.e. the site runs behind your own reverse proxy such as Nginx that sets the header).
 * Otherwise every visitor shares one "direct" bucket and the limits below are relaxed to match.
 */
export async function clientId(): Promise<{ ip: string; trusted: boolean }> {
  const trusted = process.env.TRUST_PROXY === "true";
  if (!trusted) return { ip: "direct", trusted };
  const h = await headers();
  const xff = h.get("x-forwarded-for");
  const ip = h.get("x-real-ip") || xff?.split(",").pop()?.trim() || "unknown"; // rightmost = added by your proxy
  return { ip, trusted };
}
